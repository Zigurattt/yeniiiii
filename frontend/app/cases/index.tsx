import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, Case } from "@/src/api";
import { useAuth } from "@/src/auth";
import { demoCases } from "@/src/demo";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

export default function CasesList() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [items, setItems] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemo) {
        setItems(demoCases as any);
      } else {
        const r = await api<Case[]>("/cases");
        setItems(r);
      }
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const statusColor = (s: string) => ({
    draft: colors.textTertiary,
    open: colors.statusPending,
    in_progress: colors.info,
    hearing: colors.statusConfirmed,
    closed: colors.textPrimary,
    archived: colors.textTertiary,
  } as any)[s] || colors.textPrimary;

  const statusLabel = (s: string) => ({
    draft: "Taslak",
    open: "Açık",
    in_progress: "Devam Ediyor",
    hearing: "Duruşma",
    closed: "Kapalı",
    archived: "Arşivlendi",
  } as any)[s] || s;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="cases-back">
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Davalarım</Text>
        <Pressable onPress={() => router.push("/cases/new")} style={styles.addBtn} testID="cases-add-btn">
          <Feather name="plus" size={20} color="#fff" />
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="folder" size={48} color={colors.textTertiary} />
          <Text style={styles.emptyTitle}>Henüz dava yok</Text>
          <Text style={styles.emptyText}>
            Yeni bir dava ekleyerek başlayın. Duruşma takibi, dosya yönetimi ve mesaj geçmişi
            tek yerden takip edilir.
          </Text>
          <Pressable
            onPress={() => router.push("/cases/new")}
            style={styles.cta}
            testID="cases-empty-add"
          >
            <Feather name="plus" size={16} color="#fff" />
            <Text style={styles.ctaText}>Yeni Dava Ekle</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 60)}>
              <Pressable
                onPress={() => router.push({ pathname: "/cases/[id]", params: { id: item.id } })}
                style={styles.card}
                testID={`case-${item.id}`}
              >
                <View style={styles.cardHead}>
                  <Text style={styles.caseType}>{item.case_type}</Text>
                  <View style={[styles.pill, { backgroundColor: statusColor(item.status) }]}>
                    <Text style={styles.pillText}>{statusLabel(item.status)}</Text>
                  </View>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                {item.client_name || item.lawyer_name ? (
                  <Text style={styles.cardSub}>
                    {item.client_name ? `Müvekkil: ${item.client_name}` : ""}
                    {item.client_name && item.lawyer_name ? " • " : ""}
                    {item.lawyer_name ? `Avukat: ${item.lawyer_name}` : ""}
                  </Text>
                ) : null}
                {item.next_hearing_at ? (
                  <View style={styles.metaRow}>
                    <Feather name="calendar" size={12} color={colors.primary} />
                    <Text style={styles.metaText}>
                      Sonraki duruşma:{" "}
                      {new Date(item.next_hearing_at).toLocaleString("tr-TR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </Animated.View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { padding: spacing.xl, alignItems: "center", gap: spacing.sm, marginTop: spacing.xl },
  emptyTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md },
  emptyText: { ...typography.body2, color: colors.textSecondary, textAlign: "center", maxWidth: 300 },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: radii.lg,
    marginTop: spacing.lg,
  },
  ctaText: { color: "#fff", ...typography.button },
  card: {
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  caseType: { ...typography.caption, color: colors.primary, fontFamily: "Inter_600SemiBold" },
  cardTitle: { ...typography.h4, color: colors.textPrimary, marginTop: 6 },
  cardSub: { ...typography.body2, color: colors.textSecondary, marginTop: 4 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  pillText: { color: "#fff", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  metaText: { ...typography.caption, color: colors.textSecondary },
});

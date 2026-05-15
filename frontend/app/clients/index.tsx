import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type ClientRow = {
  id: string;
  name: string;
  last_at: string;
  appointment_count: number;
};

export default function MyClients() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [items, setItems] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemo) {
        setItems([
          { id: "c1", name: "Ahmet Yılmaz", last_at: new Date(Date.now() - 86400000 * 3).toISOString(), appointment_count: 4 },
          { id: "c2", name: "Ayşe Demir", last_at: new Date(Date.now() - 86400000 * 8).toISOString(), appointment_count: 2 },
          { id: "c3", name: "Mehmet Çelik", last_at: new Date(Date.now() - 86400000 * 14).toISOString(), appointment_count: 1 },
        ]);
      } else {
        const r = await api<ClientRow[]>("/lawyer/clients");
        setItems(r);
      }
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="clients-back">
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Müvekkillerim</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="users" size={42} color={colors.textTertiary} />
          <Text style={styles.emptyText}>Henüz müvekkil yok</Text>
          <Text style={styles.emptySub}>Randevu kabul ettiğinizde müvekkilleriniz burada listelenir.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 60)}>
              <Pressable
                onPress={() => router.push({ pathname: "/clients/[id]", params: { id: item.id } })}
                style={styles.card}
                testID={`client-${item.id}`}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {item.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {item.appointment_count} görüşme • Son:{" "}
                    {new Date(item.last_at).toLocaleDateString("tr-TR")}
                  </Text>
                </View>
                <View style={styles.actions}>
                  <View style={styles.pill}><Text style={styles.pillText}>360°</Text></View>
                  <Feather name="chevron-right" size={18} color={colors.textTertiary} />
                </View>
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
  title: { ...typography.h3, color: colors.textPrimary },
  empty: { padding: spacing.xxl, alignItems: "center", gap: spacing.sm },
  emptyText: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md },
  emptySub: { ...typography.body2, color: colors.textSecondary, textAlign: "center", maxWidth: 280 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontFamily: "CormorantGaramond_700Bold", fontSize: 16 },
  name: { ...typography.body2Bold, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: "row", alignItems: "center", gap: 6 },
  pill: {
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillText: { ...typography.caption, color: colors.primary, fontFamily: "Inter_600SemiBold", fontSize: 10 },
});

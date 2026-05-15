import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Hearing = {
  id: string;
  case_id?: string | null;
  title: string;
  court?: string | null;
  hearing_at: string;
  location?: string | null;
  notes?: string | null;
};

export default function Hearings() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [items, setItems] = useState<Hearing[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemo) {
        setItems([
          { id: "h1", title: "Yılmaz vs ABC AŞ – 1. Celse", court: "İstanbul 7. İş M.", hearing_at: new Date(Date.now() + 86400000 * 3).toISOString(), location: "Salon 4", notes: "Tanık dinleme" },
          { id: "h2", title: "Demir Boşanma", court: "İstanbul 2. Aile M.", hearing_at: new Date(Date.now() + 86400000 * 14).toISOString(), location: "Çağlayan" },
        ]);
      } else {
        const r = await api<Hearing[]>("/lawyer/hearings");
        setItems(r);
      }
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const upcoming = items.filter((h) => new Date(h.hearing_at) >= new Date());
  const past = items.filter((h) => new Date(h.hearing_at) < new Date());

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Duruşmalar & Süreler</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={[
            { type: "header", text: "Yaklaşan" } as any,
            ...upcoming.map((u) => ({ ...u, type: "upcoming" })),
            { type: "header", text: "Geçmiş" } as any,
            ...past.map((p) => ({ ...p, type: "past" })),
          ]}
          keyExtractor={(it: any, idx) => it.id ?? `h-${idx}`}
          contentContainerStyle={{ padding: spacing.lg, gap: 8 }}
          renderItem={({ item, index }) => {
            if (item.type === "header") {
              return <Text style={styles.sectionTitle}>{item.text}</Text>;
            }
            const h: Hearing = item as any;
            const date = new Date(h.hearing_at);
            const dayMonth = date.toLocaleDateString("tr-TR", { day: "2-digit", month: "short" });
            const time = date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
            const inPast = date < new Date();
            return (
              <Animated.View entering={FadeInDown.delay(index * 30)}>
                <View style={[styles.card, inPast && { opacity: 0.6 }]}>
                  <View style={[styles.dateBox, inPast && { backgroundColor: colors.surface }]}>
                    <Text style={[styles.dateMonth, inPast && { color: colors.textSecondary }]}>{dayMonth.split(" ")[1]}</Text>
                    <Text style={[styles.dateDay, inPast && { color: colors.textPrimary }]}>{dayMonth.split(" ")[0]}</Text>
                    <Text style={[styles.dateTime, inPast && { color: colors.textTertiary }]}>{time}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hTitle}>{h.title}</Text>
                    {h.court && <Text style={styles.hCourt}>{h.court}</Text>}
                    {h.location && (
                      <View style={styles.metaRow}>
                        <Feather name="map-pin" size={11} color={colors.textTertiary} />
                        <Text style={styles.hMeta}>{h.location}</Text>
                      </View>
                    )}
                    {h.notes && <Text style={styles.hNotes}>{h.notes}</Text>}
                  </View>
                </View>
              </Animated.View>
            );
          }}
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
  sectionTitle: { ...typography.overline, color: colors.primary, marginTop: spacing.md, marginBottom: 4 },
  card: {
    flexDirection: "row",
    gap: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.sm,
  },
  dateBox: {
    width: 60,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    alignItems: "center",
    paddingVertical: 8,
  },
  dateMonth: { ...typography.caption, color: "#fff", fontSize: 10, textTransform: "uppercase", letterSpacing: 1 },
  dateDay: { ...typography.h2, color: "#fff", fontSize: 24, lineHeight: 28 },
  dateTime: { ...typography.caption, color: "rgba(255,255,255,0.8)", fontSize: 11 },
  hTitle: { ...typography.body1, color: colors.textPrimary, fontFamily: "Inter_600SemiBold" },
  hCourt: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  hMeta: { ...typography.caption, color: colors.textTertiary },
  hNotes: { ...typography.caption, color: colors.textPrimary, marginTop: 6, lineHeight: 16, fontStyle: "italic" },
});

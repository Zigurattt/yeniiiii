import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Weeks = { year: number; week: number; amount: number; count: number };
type Earnings = { weeks: Weeks[]; total_period: number; pending_payout: number };

export default function FinanceScreen() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [data, setData] = useState<Earnings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        if (isDemo) {
          setData({
            weeks: [
              { year: 2026, week: 18, amount: 18500, count: 6 },
              { year: 2026, week: 19, amount: 22000, count: 8 },
              { year: 2026, week: 20, amount: 16800, count: 5 },
              { year: 2026, week: 21, amount: 28700, count: 11 },
            ],
            total_period: 86000,
            pending_payout: 79120,
          });
        } else {
          const r = await api<Earnings>("/lawyer/earnings");
          setData(r);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [isDemo]);

  const max = Math.max(1, ...((data?.weeks ?? []).map((w) => w.amount)));

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Gelir & Hakediş</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
          <Animated.View entering={FadeInDown} style={styles.heroCard}>
            <Text style={styles.heroLabel}>Toplam Dönem Kazancı</Text>
            <Text style={styles.heroValue}>₺{(data?.total_period ?? 0).toLocaleString("tr-TR")}</Text>
            <View style={styles.heroSub}>
              <Feather name="info" size={12} color="rgba(255,255,255,0.85)" />
              <Text style={styles.heroSubText}>
                Hakediş (%8 platform kesinti sonrası): ₺
                {(data?.pending_payout ?? 0).toLocaleString("tr-TR")}
              </Text>
            </View>
          </Animated.View>

          <Text style={styles.sectionTitle}>Haftalık Hakediş</Text>
          <View style={styles.bars}>
            {(data?.weeks ?? []).map((w, idx) => (
              <Animated.View
                key={`${w.year}-${w.week}`}
                entering={FadeInDown.delay(idx * 80)}
                style={styles.barCol}
              >
                <View style={[styles.bar, { height: 60 + (w.amount / max) * 120 }]} />
                <Text style={styles.barAmount}>₺{(w.amount / 1000).toFixed(1)}k</Text>
                <Text style={styles.barWeek}>H{w.week}</Text>
              </Animated.View>
            ))}
          </View>

          <View style={styles.kpiRow}>
            <Kpi
              label="Görüşme"
              value={(data?.weeks ?? []).reduce((s, w) => s + w.count, 0).toString()}
              icon="users"
            />
            <Kpi
              label="Hafta"
              value={String((data?.weeks ?? []).length)}
              icon="calendar"
            />
            <Kpi label="Ort. Tarife" value="₺2.6k" icon="dollar-sign" />
          </View>

          <Pressable
            onPress={() => router.push("/subscription")}
            style={styles.upgradeBox}
            testID="finance-upgrade-btn"
          >
            <View style={styles.iconBubble}>
              <Feather name="zap" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.upgradeTitle}>Pro'ya Geç</Text>
              <Text style={styles.upgradeText}>
                Komisyon %5'e düşer, AI araçları sınırsız olur.
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textTertiary} />
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const Kpi: React.FC<{ label: string; value: string; icon: keyof typeof Feather.glyphMap }> = ({
  label,
  value,
  icon,
}) => (
  <View style={styles.kpiCard}>
    <View style={styles.kpiIcon}>
      <Feather name={icon} size={14} color={colors.primary} />
    </View>
    <Text style={styles.kpiValue}>{value}</Text>
    <Text style={styles.kpiLabel}>{label}</Text>
  </View>
);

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
  heroCard: {
    backgroundColor: colors.primary,
    padding: spacing.lg,
    borderRadius: radii.lg,
    marginBottom: spacing.lg,
    ...shadows.md,
  },
  heroLabel: { ...typography.overline, color: "rgba(255,255,255,0.8)" },
  heroValue: { ...typography.h1, color: "#fff", fontSize: 40, lineHeight: 44, marginTop: 4 },
  heroSub: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  heroSubText: { ...typography.caption, color: "rgba(255,255,255,0.85)" },
  sectionTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.md },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    minHeight: 220,
    justifyContent: "space-around",
  },
  barCol: { alignItems: "center", flex: 1 },
  bar: {
    width: "70%",
    backgroundColor: colors.primary,
    borderRadius: 6,
  },
  barAmount: { ...typography.caption, color: colors.textPrimary, marginTop: 6, fontFamily: "Inter_600SemiBold" },
  barWeek: { ...typography.caption, color: colors.textTertiary, fontSize: 10 },
  kpiRow: { flexDirection: "row", gap: 8, marginTop: spacing.lg },
  kpiCard: {
    flex: 1,
    padding: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "flex-start",
    ...shadows.sm,
  },
  kpiIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(122,31,43,0.08)",
    marginBottom: 6,
  },
  kpiValue: { ...typography.h3, color: colors.textPrimary, fontSize: 20 },
  kpiLabel: { ...typography.caption, color: colors.textSecondary },
  upgradeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "rgba(122,31,43,0.05)",
    borderRadius: radii.lg,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  upgradeTitle: { ...typography.body2Bold, color: colors.textPrimary },
  upgradeText: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
});

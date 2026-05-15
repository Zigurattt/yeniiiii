import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { API_BASE, Verification } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

const ADMIN_KEY = process.env.EXPO_PUBLIC_ADMIN_API_KEY ?? "admin-secret-change-me-1234567890";

async function adminCall<T = any>(path: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Key": ADMIN_KEY,
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let parsed: any = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text; }
  if (!res.ok) throw new Error(parsed?.detail || `HTTP ${res.status}`);
  return parsed as T;
}

export default function AdminScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");

  const load = async () => {
    setLoading(true);
    try {
      const [s, v] = await Promise.all([
        adminCall("/admin/stats"),
        adminCall<Verification[]>(`/admin/verifications?status=${tab}`),
      ]);
      setStats(s);
      setVerifications(v);
    } catch (e: any) {
      Alert.alert("Admin Hata", e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const decide = async (id: string, approve: boolean) => {
    Alert.alert(
      approve ? "Onayla" : "Reddet",
      approve ? "Bu avukatı onaylamak istiyor musunuz?" : "Reddetme sebebi opsiyoneldir.",
      [
        { text: "İptal", style: "cancel" },
        {
          text: approve ? "Onayla" : "Reddet",
          style: approve ? "default" : "destructive",
          onPress: async () => {
            try {
              await adminCall(`/admin/verifications/${id}/decide`, {
                method: "POST",
                body: { approve, reviewer_note: approve ? "Onaylandı" : "Bilgi yetersiz" },
              });
              await load();
            } catch (e: any) {
              Alert.alert("Hata", e.message);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="admin-back">
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Admin Paneli</Text>
        <Feather name="settings" size={18} color={colors.primary} />
      </View>

      <View style={styles.statsRow}>
        <Stat label="Avukat" value={stats?.lawyers ?? "-"} icon="briefcase" />
        <Stat label="Müvekkil" value={stats?.clients ?? "-"} icon="user" />
        <Stat label="Bekleyen" value={stats?.pending_verifications ?? "-"} icon="clock" tone={colors.warning} />
      </View>

      <View style={styles.tabs}>
        {(["pending", "approved", "rejected"] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => setTab(k)}
            style={[styles.tab, tab === k && styles.tabActive]}
            testID={`admin-tab-${k}`}
          >
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>
              {k === "pending" ? "Bekleyen" : k === "approved" ? "Onaylı" : "Reddedilen"}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={verifications}
          keyExtractor={(v) => v.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="inbox" size={36} color={colors.textTertiary} />
              <Text style={styles.emptyText}>Bu sekmede kayıt yok.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardName}>{item.full_name}</Text>
                <Text style={styles.cardBar}>
                  {item.bar_city} Barosu - Sicil {item.bar_number}
                </Text>
                <Text style={styles.cardMeta}>{item.phone}</Text>
              </View>
              {tab === "pending" && (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pressable
                    onPress={() => decide(item.id, true)}
                    style={[styles.actionBtn, { backgroundColor: colors.success }]}
                    testID={`admin-approve-${item.id}`}
                  >
                    <Feather name="check" size={16} color="#fff" />
                  </Pressable>
                  <Pressable
                    onPress={() => decide(item.id, false)}
                    style={[styles.actionBtn, { backgroundColor: colors.error }]}
                    testID={`admin-reject-${item.id}`}
                  >
                    <Feather name="x" size={16} color="#fff" />
                  </Pressable>
                </View>
              )}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const Stat: React.FC<{ label: string; value: any; icon: keyof typeof Feather.glyphMap; tone?: string }> = ({
  label,
  value,
  icon,
  tone = colors.primary,
}) => (
  <View style={styles.statCard}>
    <View style={[styles.statIcon, { backgroundColor: tone + "1A" }]}>
      <Feather name={icon} size={14} color={tone} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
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
  title: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  statsRow: { flexDirection: "row", gap: 8, padding: spacing.lg },
  statCard: {
    flex: 1,
    padding: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  statValue: { ...typography.h3, color: colors.textPrimary, fontSize: 20 },
  statLabel: { ...typography.caption, color: colors.textSecondary },
  tabs: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { ...typography.caption, color: colors.textSecondary, fontFamily: "Inter_600SemiBold" },
  tabTextActive: { color: "#fff" },
  empty: { padding: spacing.xxl, alignItems: "center", gap: spacing.sm },
  emptyText: { ...typography.body2, color: colors.textTertiary, marginTop: spacing.sm },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.sm,
  },
  cardName: { ...typography.body1, color: colors.textPrimary, fontFamily: "Inter_600SemiBold" },
  cardBar: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  cardMeta: { ...typography.caption, color: colors.textTertiary, marginTop: 2 },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});

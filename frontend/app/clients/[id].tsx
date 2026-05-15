import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Tab = "overview" | "cases" | "appointments" | "payments";

const TABS: { key: Tab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { key: "overview", label: "Genel", icon: "user" },
  { key: "cases", label: "Davalar", icon: "folder" },
  { key: "appointments", label: "Görüşmeler", icon: "calendar" },
  { key: "payments", label: "Mali", icon: "credit-card" },
];

export default function Client360() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDemo } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        if (isDemo) {
          setData({
            client: {
              id: String(id),
              full_name: "Ahmet Yılmaz",
              email: "ahmet.yilmaz@example.com",
              phone: "+90 555 123 45 67",
            },
            stats: { appointments: 4, cases: 2, messages: 24, total_paid: 9500 },
            appointments: [
              { id: "a1", title: "İlk görüşme", scheduled_at: new Date(Date.now() + 86400000).toISOString(), status: "confirmed", fee: 2500 },
              { id: "a2", title: "İş davası ön değerlendirme", scheduled_at: new Date(Date.now() - 86400000 * 7).toISOString(), status: "completed", fee: 2000 },
            ],
            cases: [
              { id: "k1", title: "Yılmaz vs ABC AŞ", case_type: "İş Hukuku", status: "open", updated_at: new Date().toISOString() },
            ],
            payments: [
              { id: "p1", amount: 2500, status: "succeeded", created_at: new Date(Date.now() - 86400000 * 30).toISOString(), purpose: "appointment" },
              { id: "p2", amount: 7000, status: "succeeded", created_at: new Date(Date.now() - 86400000 * 60).toISOString(), purpose: "retainer" },
            ],
          });
        } else {
          const r = await api<any>(`/lawyer/clients/${id}`);
          setData(r);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isDemo]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }
  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ alignItems: "center", marginTop: 40 }}>
          <Text>Müvekkil bulunamadı</Text>
        </View>
      </SafeAreaView>
    );
  }

  const c = data.client ?? {};
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="client-360-back">
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Müvekkil 360°</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <Animated.View entering={FadeInDown} style={styles.heroCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(c.full_name ?? "?").split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.clientName}>{c.full_name ?? "Müvekkil"}</Text>
          <Text style={styles.clientMeta}>{c.email}</Text>
          {c.phone && <Text style={styles.clientMeta}>{c.phone}</Text>}

          <View style={styles.kpiRow}>
            <Kpi label="Görüşme" value={data.stats?.appointments ?? 0} icon="calendar" />
            <Kpi label="Dava" value={data.stats?.cases ?? 0} icon="folder" />
            <Kpi label="Mesaj" value={data.stats?.messages ?? 0} icon="message-circle" />
            <Kpi label="Ödenen" value={`₺${((data.stats?.total_paid ?? 0) / 1000).toFixed(1)}k`} icon="credit-card" />
          </View>
        </Animated.View>

        <View style={styles.tabs}>
          {TABS.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
              testID={`client-tab-${t.key}`}
            >
              <Feather name={t.icon} size={14} color={tab === t.key ? "#fff" : colors.textSecondary} />
              <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          {tab === "overview" && <OverviewSection data={data} />}
          {tab === "cases" && (
            <Section
              items={data.cases ?? []}
              empty="Bu müvekkil için dava yok."
              render={(c: any) => (
                <ListCard
                  key={c.id}
                  title={c.title}
                  subtitle={`${c.case_type ?? ""} • ${c.status ?? ""}`}
                  icon="folder"
                  onPress={() => router.push({ pathname: "/cases/[id]", params: { id: c.id } })}
                />
              )}
            />
          )}
          {tab === "appointments" && (
            <Section
              items={data.appointments ?? []}
              empty="Görüşme yok."
              render={(a: any) => (
                <ListCard
                  key={a.id}
                  title={a.title ?? "Görüşme"}
                  subtitle={`${new Date(a.scheduled_at).toLocaleString("tr-TR")} • ₺${a.fee ?? 0}`}
                  icon="calendar"
                  badge={a.status}
                />
              )}
            />
          )}
          {tab === "payments" && (
            <Section
              items={data.payments ?? []}
              empty="Henüz ödeme yok."
              render={(p: any) => (
                <ListCard
                  key={p.id}
                  title={`₺${p.amount?.toLocaleString("tr-TR")}`}
                  subtitle={`${p.purpose ?? ""} • ${new Date(p.created_at).toLocaleDateString("tr-TR")}`}
                  icon="credit-card"
                  badge={p.status}
                  badgeTone={p.status === "succeeded" ? colors.success : colors.warning}
                />
              )}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const Kpi: React.FC<{ label: string; value: any; icon: keyof typeof Feather.glyphMap }> = ({
  label,
  value,
  icon,
}) => (
  <View style={styles.kpiCard}>
    <Feather name={icon} size={12} color={colors.primary} />
    <Text style={styles.kpiValue}>{value}</Text>
    <Text style={styles.kpiLabel}>{label}</Text>
  </View>
);

const Section: React.FC<{ items: any[]; empty: string; render: (i: any) => React.ReactNode }> = ({
  items,
  empty,
  render,
}) =>
  items.length === 0 ? (
    <Text style={styles.emptyText}>{empty}</Text>
  ) : (
    <View style={{ gap: spacing.sm }}>{items.map((i) => render(i))}</View>
  );

const OverviewSection: React.FC<{ data: any }> = ({ data }) => (
  <View style={{ gap: spacing.sm }}>
    <Text style={styles.overlineDark}>AI ÖZETİ</Text>
    <View style={styles.aiBox}>
      <Feather name="cpu" size={14} color={colors.primary} />
      <Text style={styles.aiText}>
        Müvekkil aktif. {data.stats?.cases ?? 0} dava, {data.stats?.appointments ?? 0} görüşme.{" "}
        Toplam ₺{(data.stats?.total_paid ?? 0).toLocaleString("tr-TR")} ödeme yaptı.
      </Text>
    </View>
    <Text style={styles.overlineDark}>SON AKTİVİTE</Text>
    {(data.appointments ?? []).slice(0, 3).map((a: any) => (
      <ListCard
        key={a.id}
        title={a.title ?? "Görüşme"}
        subtitle={new Date(a.scheduled_at).toLocaleString("tr-TR")}
        icon="calendar"
      />
    ))}
  </View>
);

const ListCard: React.FC<{
  title: string;
  subtitle?: string;
  icon: keyof typeof Feather.glyphMap;
  badge?: string;
  badgeTone?: string;
  onPress?: () => void;
}> = ({ title, subtitle, icon, badge, badgeTone, onPress }) => (
  <Pressable onPress={onPress} style={styles.listItem} disabled={!onPress}>
    <View style={styles.listIcon}>
      <Feather name={icon} size={16} color={colors.primary} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.listTitle}>{title}</Text>
      {subtitle && <Text style={styles.listSub}>{subtitle}</Text>}
    </View>
    {badge && (
      <View style={[styles.badge, badgeTone ? { backgroundColor: badgeTone } : null]}>
        <Text style={styles.badgeText}>{badge}</Text>
      </View>
    )}
  </Pressable>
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
  heroCard: { alignItems: "center", padding: spacing.lg, gap: 4 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  avatarText: { color: "#fff", ...typography.h2, fontFamily: "CormorantGaramond_700Bold" },
  clientName: { ...typography.h2, color: colors.textPrimary, fontFamily: "CormorantGaramond_700Bold" },
  clientMeta: { ...typography.body2, color: colors.textSecondary },
  kpiRow: { flexDirection: "row", gap: 8, marginTop: spacing.lg, paddingHorizontal: spacing.md, flexWrap: "wrap", justifyContent: "center" },
  kpiCard: {
    width: 76,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    alignItems: "center",
    gap: 2,
  },
  kpiValue: { ...typography.body1, color: colors.textPrimary, fontFamily: "Inter_700Bold" },
  kpiLabel: { ...typography.caption, color: colors.textSecondary, fontSize: 10 },
  tabs: { flexDirection: "row", gap: 6, paddingHorizontal: spacing.lg, marginTop: spacing.sm },
  tabBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { ...typography.caption, color: colors.textSecondary, fontFamily: "Inter_600SemiBold" },
  tabTextActive: { color: "#fff" },
  overlineDark: { ...typography.overline, color: colors.textTertiary, marginTop: spacing.md },
  aiBox: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "rgba(122,31,43,0.05)",
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  aiText: { ...typography.body2, color: colors.textPrimary, flex: 1, lineHeight: 18 },
  emptyText: { ...typography.body2, color: colors.textTertiary, textAlign: "center", marginTop: spacing.lg },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "#fff",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  listIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  listTitle: { ...typography.body2Bold, color: colors.textPrimary },
  listSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  badgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
});

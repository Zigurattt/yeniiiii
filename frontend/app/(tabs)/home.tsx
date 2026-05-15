import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Appointment, api, Lawyer, Notif } from "@/src/api";
import { useAuth } from "@/src/auth";
import { LawyerCard } from "@/src/components/LawyerCard";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

const SPECS = [
  { key: "Aile Hukuku", icon: "heart" as const },
  { key: "Ceza Hukuku", icon: "shield" as const },
  { key: "İş Hukuku", icon: "briefcase" as const },
  { key: "Ticaret Hukuku", icon: "trending-up" as const },
  { key: "Gayrimenkul Hukuku", icon: "home" as const },
  { key: "Tüketici Hukuku", icon: "shopping-bag" as const },
];

export default function Home() {
  const { user } = useAuth();
  if (user?.role === "lawyer") return <LawyerHome />;
  return <ClientHome />;
}

// ─────────────────────────────────────────────────────────────────────────────
// CLIENT HOME
// ─────────────────────────────────────────────────────────────────────────────
const ClientHome = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [suggested, setSuggested] = useState<Lawyer[]>([]);
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [unread, setUnread] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [lawyers, mine, notifs] = await Promise.all([
        api<Lawyer[]>("/lawyers?sort=rating"),
        api<Appointment[]>("/appointments"),
        api<Notif[]>("/notifications"),
      ]);
      setSuggested(lawyers.slice(0, 6));
      setAppts(mine.filter((a) => a.status !== "completed" && a.status !== "cancelled").slice(0, 3));
      setUnread(notifs.filter((n) => !n.read).length);
    } catch (e) {
      console.warn("home load failed", e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Merhaba,</Text>
            <Animated.Text entering={FadeInUp.duration(400)} style={styles.userName}>
              {user?.full_name?.split(" ")[0] ?? "Misafir"}
            </Animated.Text>
          </View>
          <Pressable
            onPress={() => router.push("/notifications")}
            style={styles.bellBtn}
            testID="home-notifications-btn"
          >
            <Feather name="bell" size={20} color={colors.textPrimary} />
            {unread > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push("/(tabs)/search")}
          style={styles.searchBar}
          testID="home-search-cta"
        >
          <Feather name="search" size={18} color={colors.textTertiary} />
          <Text style={styles.searchPlaceholder}>Şehir, uzmanlık veya isim ara…</Text>
        </Pressable>

        {/* SPECIALIZATIONS */}
        <Text style={styles.sectionTitle}>Uzmanlık Alanları</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 10 }}
          data={SPECS}
          keyExtractor={(i) => i.key}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 60)}>
              <Pressable
                style={styles.specPill}
                onPress={() =>
                  router.push({ pathname: "/(tabs)/search", params: { spec: item.key } })
                }
                testID={`home-spec-${item.key}`}
              >
                <View style={styles.specIconWrap}>
                  <Feather name={item.icon} size={16} color={colors.primary} />
                </View>
                <Text style={styles.specText}>{item.key}</Text>
              </Pressable>
            </Animated.View>
          )}
        />

        {/* UPCOMING APPTS */}
        {appts.length > 0 ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleInline}>Yaklaşan Randevuların</Text>
              <Pressable onPress={() => router.push("/(tabs)/appointments")}>
                <Text style={styles.linkAccent}>Tümü</Text>
              </Pressable>
            </View>
            {appts.map((a, idx) => (
              <Animated.View
                key={a.id}
                entering={FadeInDown.delay(idx * 80).springify()}
                style={{ paddingHorizontal: spacing.lg }}
              >
                <View style={styles.apptCard}>
                  {a.lawyer_avatar ? (
                    <Image source={{ uri: a.lawyer_avatar }} style={styles.apptAvatar} />
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.apptName}>{a.lawyer_name}</Text>
                    <Text style={styles.apptDate}>
                      {new Date(a.scheduled_at).toLocaleString("tr-TR", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      • {a.consultation_type === "online" ? "Online" : "Ofiste"}
                    </Text>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: statusColor(a.status) }]}>
                    <Text style={styles.statusText}>{statusLabel(a.status)}</Text>
                  </View>
                </View>
              </Animated.View>
            ))}
          </>
        ) : null}

        {/* SUGGESTED LAWYERS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitleInline}>Önerilen Avukatlar</Text>
          <Pressable onPress={() => router.push("/(tabs)/search")}>
            <Text style={styles.linkAccent}>Tümü</Text>
          </Pressable>
        </View>
        <View style={{ paddingHorizontal: spacing.lg }}>
          {suggested.map((l, idx) => (
            <LawyerCard
              key={l.id}
              lawyer={l}
              index={idx}
              onPress={() => router.push({ pathname: "/lawyer/[id]", params: { id: l.id } })}
              testID={`home-lawyer-${l.id}`}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// LAWYER HOME
// ─────────────────────────────────────────────────────────────────────────────
type Stats = { pending: number; confirmed: number; completed: number; today: number; earnings: number };

const LawyerHome = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [appts, setAppts] = useState<Appointment[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [s, a] = await Promise.all([
          api<Stats>("/lawyer/stats"),
          api<Appointment[]>("/appointments"),
        ]);
        setStats(s);
        setAppts(a.slice(0, 5));
      } catch (e) {
        console.warn(e);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Text style={styles.greeting}>Hoşgeldin,</Text>
        <Text style={styles.userName}>{user?.full_name}</Text>

        <Animated.View entering={FadeInDown.delay(150)} style={styles.bento}>
          <BentoCard
            label="Bekleyen"
            value={stats?.pending ?? 0}
            icon="clock"
            tone={colors.statusPending}
          />
          <BentoCard
            label="Bugün"
            value={stats?.today ?? 0}
            icon="calendar"
            tone={colors.primary}
          />
          <BentoCard
            label="Onaylı"
            value={stats?.confirmed ?? 0}
            icon="check-circle"
            tone={colors.statusConfirmed}
          />
          <BentoCard
            label="Tamamlanan"
            value={stats?.completed ?? 0}
            icon="award"
            tone={colors.textPrimary}
          />
        </Animated.View>

        <View style={styles.earningsCard}>
          <View>
            <Text style={styles.earnLabel}>Toplam Kazanç</Text>
            <Text style={styles.earnValue}>
              ₺ {(stats?.earnings ?? 0).toLocaleString("tr-TR")}
            </Text>
          </View>
          <Feather name="trending-up" size={28} color="#fff" />
        </View>

        <View style={[styles.sectionHeader, { paddingHorizontal: 0 }]}>
          <Text style={styles.sectionTitleInline}>Son Talepler</Text>
          <Pressable onPress={() => router.push("/(tabs)/appointments")}>
            <Text style={styles.linkAccent}>Tümü</Text>
          </Pressable>
        </View>
        {appts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Feather name="inbox" size={28} color={colors.textTertiary} />
            <Text style={styles.emptyText}>Henüz randevu talebi yok</Text>
          </View>
        ) : (
          appts.map((a, idx) => (
            <Animated.View key={a.id} entering={FadeInDown.delay(idx * 70).springify()}>
              <Pressable
                style={styles.requestCard}
                onPress={() => router.push("/(tabs)/appointments")}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.apptName}>{a.client_name}</Text>
                  <Text style={styles.apptDate}>
                    {new Date(a.scheduled_at).toLocaleString("tr-TR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    • {a.consultation_type === "online" ? "Online" : "Ofiste"}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: statusColor(a.status) }]}>
                  <Text style={styles.statusText}>{statusLabel(a.status)}</Text>
                </View>
              </Pressable>
            </Animated.View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const BentoCard: React.FC<{
  label: string;
  value: number;
  icon: keyof typeof Feather.glyphMap;
  tone: string;
}> = ({ label, value, icon, tone }) => (
  <View style={styles.bentoCard}>
    <View style={[styles.bentoIconWrap, { backgroundColor: tone + "1A" }]}>
      <Feather name={icon} size={16} color={tone} />
    </View>
    <Text style={styles.bentoValue}>{value}</Text>
    <Text style={styles.bentoLabel}>{label}</Text>
  </View>
);

function statusColor(s: Appointment["status"]) {
  return {
    pending: colors.statusPending,
    confirmed: colors.statusConfirmed,
    completed: colors.statusCompleted,
    cancelled: colors.statusCancelled,
  }[s];
}

function statusLabel(s: Appointment["status"]) {
  return { pending: "Beklemede", confirmed: "Onaylı", completed: "Tamam", cancelled: "İptal" }[s];
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
  },
  greeting: { ...typography.body2, color: colors.textSecondary },
  userName: { ...typography.h1, color: colors.textPrimary, fontSize: 34, lineHeight: 38 },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 8,
    right: 8,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchPlaceholder: { ...typography.body2, color: colors.textTertiary },
  sectionTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitleInline: { ...typography.h4, color: colors.textPrimary },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  linkAccent: { ...typography.body2Bold, color: colors.primary },
  specPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  specIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  specText: { ...typography.body2Bold, color: colors.textPrimary },
  apptCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  apptAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface },
  apptName: { ...typography.body2Bold, color: colors.textPrimary },
  apptDate: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  statusText: { color: "#fff", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  // lawyer
  bento: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  bentoCard: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
    ...shadows.sm,
  },
  bentoIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  bentoValue: { ...typography.h2, color: colors.textPrimary, fontSize: 28, lineHeight: 32 },
  bentoLabel: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  earningsCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  earnLabel: { ...typography.overline, color: "rgba(255,255,255,0.8)" },
  earnValue: { ...typography.h2, color: "#fff", marginTop: 4 },
  requestCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  emptyBox: {
    alignItems: "center",
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
  },
  emptyText: { ...typography.body2, color: colors.textTertiary, marginTop: spacing.sm },
});

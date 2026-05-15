// Lawyer-focused dashboard tab: today's todos, deadlines, quick stats,
// plus a top-right notifications bell that opens a bottom sheet with the
// latest messages + upcoming deadlines.
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { api, Appointment, ConversationSummary, Notif } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Hearing = { id: string; title: string; hearing_at: string; court?: string | null };

export default function Panel() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isDemo } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [hearings, setHearings] = useState<Hearing[]>([]);
  const [convos, setConvos] = useState<ConversationSummary[]>([]);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);
  const [bellOpen, setBellOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemo) {
        setAppointments([
          { id: "a1", lawyer_id: "demo-lawyer", client_id: "demo-client", lawyer_name: "Av. Demo", client_name: "Ahmet Yılmaz", scheduled_at: nextHour().toISOString(), status: "confirmed", consultation_type: "online", fee: 2500, created_at: new Date().toISOString() },
          { id: "a2", lawyer_id: "demo-lawyer", client_id: "c2", lawyer_name: "Av. Demo", client_name: "Ayşe Demir", scheduled_at: laterToday().toISOString(), status: "pending", consultation_type: "office", fee: 2000, created_at: new Date().toISOString() },
        ]);
        setHearings([
          { id: "h1", title: "Yılmaz vs ABC AŞ - 1. Celse", court: "İstanbul 7. İş M.", hearing_at: addDays(3).toISOString() },
        ]);
        setConvos([
          { user_id: "c1", full_name: "Ahmet Yılmaz", role: "client", last_message: "Belgeleri yarın gönderebilirim.", last_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(), unread: 2 },
          { user_id: "c2", full_name: "Ayşe Demir", role: "client", last_message: "Teşekkürler avukat hanım.", last_at: new Date(Date.now() - 86400000).toISOString(), unread: 0 },
        ]);
        setNotifs([
          { id: "n1", user_id: "demo", title: "Yeni randevu", body: "Ahmet Yılmaz görüşme talep etti", type: "appointment", read: false, created_at: new Date().toISOString() },
        ]);
      } else {
        const [apps, hrs, cvs, ns] = await Promise.all([
          api<Appointment[]>("/appointments").catch(() => []),
          api<Hearing[]>("/lawyer/hearings").catch(() => []),
          api<ConversationSummary[]>("/conversations").catch(() => []),
          api<Notif[]>("/notifications").catch(() => []),
        ]);
        setAppointments(apps);
        setHearings(hrs);
        setConvos(cvs);
        setNotifs(ns);
      }
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const today = useMemo(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); return d;
  }, []);
  const tomorrow = new Date(today.getTime() + 86400000);

  const todayAppointments = appointments.filter(
    (a) => new Date(a.scheduled_at) >= today && new Date(a.scheduled_at) < tomorrow,
  );
  const upcomingHearings = hearings
    .filter((h) => new Date(h.hearing_at) >= today)
    .slice(0, 3);
  const unreadCount = convos.reduce((s, c) => s + (c.unread ?? 0), 0);
  const newNotifs = notifs.filter((n) => !n.read).length;
  const badgeCount = unreadCount + newNotifs + upcomingHearings.length;

  // Todos: combine today's appointments + nearest hearings into a flat list
  const todos = [
    ...todayAppointments.map((a) => ({
      id: `apt-${a.id}`,
      text: `${formatTime(a.scheduled_at)} – ${a.client_name} ile görüşme`,
      icon: "calendar" as const,
      tone: a.status === "pending" ? colors.warning : colors.primary,
      meta: a.status === "pending" ? "Onay bekliyor" : a.consultation_type === "online" ? "Online" : "Ofiste",
    })),
    ...upcomingHearings.slice(0, 2).map((h) => ({
      id: `h-${h.id}`,
      text: `Duruşma – ${h.title}`,
      icon: "alert-circle" as const,
      tone: colors.error,
      meta: `${daysUntil(h.hearing_at)} gün sonra`,
    })),
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.hello}>Merhaba,</Text>
          <Text style={styles.name}>{user?.full_name ?? "Avukat"}</Text>
        </View>
        <Pressable
          onPress={() => setBellOpen(true)}
          style={styles.bell}
          testID="panel-bell-btn"
          hitSlop={10}
        >
          <Feather name="bell" size={20} color={colors.textPrimary} />
          {badgeCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badgeCount > 9 ? "9+" : badgeCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
          {/* Bugün Yapılacaklar */}
          <Animated.View entering={FadeInDown} style={styles.todoCard}>
            <View style={styles.todoHeader}>
              <View style={styles.todoIconWrap}>
                <Feather name="check-square" size={16} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.todoTitle}>Bugün Yapılacaklar</Text>
                <Text style={styles.todoSub}>
                  {todos.length === 0 ? "Bugün için ek işin yok 🎉" : `${todos.length} görev`}
                </Text>
              </View>
            </View>
            {todos.length === 0 ? (
              <View style={styles.emptyTodo}>
                <Feather name="coffee" size={28} color={colors.textTertiary} />
                <Text style={styles.emptyTodoText}>Bütün işler güncel. Bir kahve molası iyi gider.</Text>
              </View>
            ) : (
              <View style={{ gap: 10, marginTop: spacing.md }}>
                {todos.map((t, idx) => (
                  <Animated.View key={t.id} entering={FadeInDown.delay(idx * 60)}>
                    <View style={styles.todoItem}>
                      <View style={[styles.todoDot, { backgroundColor: t.tone }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.todoItemText}>{t.text}</Text>
                        {t.meta ? <Text style={styles.todoItemMeta}>{t.meta}</Text> : null}
                      </View>
                      <Feather name={t.icon} size={16} color={t.tone} />
                    </View>
                  </Animated.View>
                ))}
              </View>
            )}
          </Animated.View>

          {/* Quick stats */}
          <View style={styles.kpiRow}>
            <Kpi label="Bugün" value={todayAppointments.length} icon="calendar" />
            <Kpi label="Duruşma" value={upcomingHearings.length} icon="clock" tone={colors.warning} />
            <Kpi label="Mesaj" value={unreadCount} icon="message-circle" tone={colors.info} />
          </View>

          {/* Quick actions */}
          <Text style={styles.section}>Hızlı Erişim</Text>
          <View style={styles.grid}>
            <Quick icon="folder" label="Davalarım" onPress={() => router.push("/cases")} testID="panel-q-cases" />
            <Quick icon="users" label="Müvekkillerim" onPress={() => router.push("/clients")} testID="panel-q-clients" />
            <Quick icon="cpu" label="AI Araçlar" onPress={() => router.push("/ai")} testID="panel-q-ai" />
            <Quick icon="layers" label="Şablonlar" onPress={() => router.push("/ai/templates")} testID="panel-q-templates" />
            <Quick icon="message-circle" label="Mesajlar" onPress={() => router.push("/(tabs)/messages" as any)} testID="panel-q-messages" badge={unreadCount} />
            <Quick icon="trending-up" label="Gelir" onPress={() => router.push("/finance")} testID="panel-q-finance" />
          </View>

          {/* Upcoming hearings */}
          {upcomingHearings.length > 0 && (
            <>
              <Text style={styles.section}>Yaklaşan Duruşmalar</Text>
              <View style={{ gap: 8 }}>
                {upcomingHearings.map((h) => (
                  <View key={h.id} style={styles.hearingCard}>
                    <View style={styles.hearingDate}>
                      <Text style={styles.hearingDay}>{new Date(h.hearing_at).getDate()}</Text>
                      <Text style={styles.hearingMonth}>
                        {new Date(h.hearing_at).toLocaleDateString("tr-TR", { month: "short" })}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.hearingTitle}>{h.title}</Text>
                      {h.court && <Text style={styles.hearingCourt}>{h.court}</Text>}
                    </View>
                    <Feather name="chevron-right" size={16} color={colors.textTertiary} />
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      )}

      {/* Notifications bottom sheet */}
      <Modal animationType="slide" transparent visible={bellOpen} onRequestClose={() => setBellOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setBellOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Bildirimler</Text>
            <Pressable onPress={() => setBellOpen(false)} hitSlop={8} testID="panel-bell-close">
              <Feather name="x" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 480 }}>
            {/* Deadlines */}
            <Text style={styles.sheetSection}>Yaklaşan Süreler</Text>
            {upcomingHearings.length === 0 ? (
              <Text style={styles.sheetEmpty}>Yaklaşan duruşma yok.</Text>
            ) : (
              upcomingHearings.map((h) => (
                <Pressable
                  key={h.id}
                  style={styles.sheetItem}
                  onPress={() => {
                    setBellOpen(false);
                    router.push("/hearings");
                  }}
                >
                  <Feather name="alert-circle" size={16} color={colors.error} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetItemTitle}>{h.title}</Text>
                    <Text style={styles.sheetItemMeta}>
                      {new Date(h.hearing_at).toLocaleString("tr-TR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </View>
                </Pressable>
              ))
            )}

            {/* Messages */}
            <Text style={styles.sheetSection}>Son Mesajlar</Text>
            {convos.length === 0 ? (
              <Text style={styles.sheetEmpty}>Mesaj yok.</Text>
            ) : (
              convos.slice(0, 5).map((c) => (
                <Pressable
                  key={c.user_id}
                  style={styles.sheetItem}
                  onPress={() => {
                    setBellOpen(false);
                    router.push({ pathname: "/chat/[id]", params: { id: c.user_id } });
                  }}
                >
                  <Feather name="message-circle" size={16} color={colors.info} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetItemTitle}>{c.full_name}</Text>
                    <Text style={styles.sheetItemMeta} numberOfLines={1}>
                      {c.last_message || "(mesaj yok)"}
                    </Text>
                  </View>
                  {c.unread > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{c.unread}</Text>
                    </View>
                  )}
                </Pressable>
              ))
            )}

            {/* Notifications */}
            <Text style={styles.sheetSection}>Sistem Bildirimleri</Text>
            {notifs.length === 0 ? (
              <Text style={styles.sheetEmpty}>Bildirim yok.</Text>
            ) : (
              notifs.slice(0, 5).map((n) => (
                <View key={n.id} style={styles.sheetItem}>
                  <Feather name="bell" size={16} color={n.read ? colors.textTertiary : colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetItemTitle}>{n.title}</Text>
                    <Text style={styles.sheetItemMeta} numberOfLines={2}>{n.body}</Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const Kpi: React.FC<{ label: string; value: any; icon: keyof typeof Feather.glyphMap; tone?: string }> = ({
  label,
  value,
  icon,
  tone = colors.primary,
}) => (
  <View style={styles.kpi}>
    <View style={[styles.kpiIcon, { backgroundColor: tone + "1A" }]}>
      <Feather name={icon} size={14} color={tone} />
    </View>
    <Text style={styles.kpiValue}>{value}</Text>
    <Text style={styles.kpiLabel}>{label}</Text>
  </View>
);

const Quick: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  testID: string;
  badge?: number;
}> = ({ icon, label, onPress, testID, badge }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [styles.quick, pressed && { opacity: 0.85 }]} testID={testID}>
    <View style={styles.quickIcon}>
      <Feather name={icon} size={18} color={colors.primary} />
      {badge && badge > 0 ? (
        <View style={styles.quickBadge}>
          <Text style={styles.quickBadgeText}>{badge}</Text>
        </View>
      ) : null}
    </View>
    <Text style={styles.quickLabel}>{label}</Text>
  </Pressable>
);

// Helpers
function nextHour() { const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0); return d; }
function laterToday() { const d = new Date(); d.setHours(d.getHours() + 4, 0, 0, 0); return d; }
function addDays(n: number) { const d = new Date(); d.setDate(d.getDate() + n); return d; }
function formatTime(iso: string) { return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); }
function daysUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.lg,
  },
  hello: { ...typography.caption, color: colors.textSecondary },
  name: { ...typography.h2, color: colors.textPrimary, fontFamily: "CormorantGaramond_700Bold" },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.error,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  badgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold" },
  todoCard: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  todoHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  todoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  todoTitle: { ...typography.h4, color: "#fff" },
  todoSub: { ...typography.caption, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  emptyTodo: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: 6,
  },
  emptyTodoText: { ...typography.caption, color: "rgba(255,255,255,0.85)", textAlign: "center" },
  todoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.12)",
    padding: 10,
    borderRadius: radii.md,
  },
  todoDot: { width: 8, height: 8, borderRadius: 4 },
  todoItemText: { ...typography.body2, color: "#fff", fontFamily: "Inter_500Medium" },
  todoItemMeta: { ...typography.caption, color: "rgba(255,255,255,0.7)", marginTop: 2 },
  kpiRow: { flexDirection: "row", gap: 8, marginTop: spacing.lg },
  kpi: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    ...shadows.sm,
  },
  kpiIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  kpiValue: { ...typography.h3, color: colors.textPrimary, fontSize: 20 },
  kpiLabel: { ...typography.caption, color: colors.textSecondary },
  section: { ...typography.h4, color: colors.textPrimary, marginTop: spacing.xl, marginBottom: spacing.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  quick: {
    width: "47%",
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.sm,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  quickBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.error,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  quickBadgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold" },
  quickLabel: { ...typography.body2Bold, color: colors.textPrimary },
  hearingCard: {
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
  hearingDate: {
    width: 50,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 6,
    alignItems: "center",
  },
  hearingDay: { ...typography.h3, color: colors.primary, fontSize: 22, lineHeight: 26 },
  hearingMonth: { ...typography.caption, color: colors.textSecondary, fontSize: 10, textTransform: "uppercase" },
  hearingTitle: { ...typography.body2Bold, color: colors.textPrimary },
  hearingCourt: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  sheetBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    maxHeight: "85%",
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: spacing.md,
  },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  sheetTitle: { ...typography.h3, color: colors.textPrimary },
  sheetSection: { ...typography.overline, color: colors.primary, marginTop: spacing.md, marginBottom: spacing.sm },
  sheetEmpty: { ...typography.caption, color: colors.textTertiary, marginVertical: 8 },
  sheetItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sheetItemTitle: { ...typography.body2Bold, color: colors.textPrimary },
  sheetItemMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
});

import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Appointment, api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Tab = "upcoming" | "past";

export default function Appointments() {
  const { user } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<Appointment[]>("/appointments");
      setAppts(data);
    } catch (e) {
      console.warn(e);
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

  const visible = appts.filter((a) => {
    const upcoming = a.status === "pending" || a.status === "confirmed";
    return tab === "upcoming" ? upcoming : !upcoming;
  });

  const updateStatus = async (id: string, status: Appointment["status"]) => {
    try {
      const updated = await api<Appointment>(`/appointments/${id}`, {
        method: "PATCH",
        body: { status },
      });
      setAppts((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } catch (e: any) {
      console.warn(e.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.headerWrap}>
        <Text style={styles.title}>Randevular</Text>
        <View style={styles.segment}>
          {(["upcoming", "past"] as Tab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.segItem, tab === t && styles.segItemActive]}
              testID={`appt-tab-${t}`}
            >
              <Text style={[styles.segText, tab === t && styles.segTextActive]}>
                {t === "upcoming" ? "Yaklaşan" : "Geçmiş"}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ padding: spacing.lg }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
            <View style={styles.card}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                {user?.role === "client" && item.lawyer_avatar ? (
                  <Image source={{ uri: item.lawyer_avatar }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <Feather name="user" size={20} color={colors.textTertiary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {user?.role === "client" ? item.lawyer_name : item.client_name}
                  </Text>
                  <Text style={styles.meta}>
                    {new Date(item.scheduled_at).toLocaleString("tr-TR", {
                      weekday: "short",
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                  <View style={styles.typeRow}>
                    <Feather
                      name={item.consultation_type === "online" ? "video" : "map-pin"}
                      size={12}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.typeText}>
                      {item.consultation_type === "online" ? "Online Görüşme" : "Ofiste Görüşme"}
                    </Text>
                  </View>
                </View>
                <View style={[styles.statusPill, { backgroundColor: statusColor(item.status) }]}>
                  <Text style={styles.statusText}>{statusLabel(item.status)}</Text>
                </View>
              </View>

              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>Ücret</Text>
                <Text style={styles.feeValue}>
                  ₺ {item.fee.toLocaleString("tr-TR")}
                </Text>
              </View>

              <View style={styles.actions}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/chat/[id]",
                      params: {
                        id: user?.role === "client" ? item.lawyer_id : item.client_id,
                        name: user?.role === "client" ? item.lawyer_name : item.client_name,
                      },
                    })
                  }
                  style={[styles.actionBtn, styles.actionGhost]}
                >
                  <Feather name="message-circle" size={14} color={colors.textPrimary} />
                  <Text style={styles.actionText}>Mesaj</Text>
                </Pressable>

                {user?.role === "lawyer" && item.status === "pending" ? (
                  <>
                    <Pressable
                      onPress={() => updateStatus(item.id, "confirmed")}
                      style={[styles.actionBtn, styles.actionPrimary]}
                      testID={`confirm-${item.id}`}
                    >
                      <Feather name="check" size={14} color="#fff" />
                      <Text style={[styles.actionText, { color: "#fff" }]}>Onayla</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => updateStatus(item.id, "cancelled")}
                      style={[styles.actionBtn, styles.actionDanger]}
                      testID={`reject-${item.id}`}
                    >
                      <Feather name="x" size={14} color={colors.error} />
                      <Text style={[styles.actionText, { color: colors.error }]}>Reddet</Text>
                    </Pressable>
                  </>
                ) : null}

                {item.status === "confirmed" && user?.role === "lawyer" ? (
                  <Pressable
                    onPress={() => updateStatus(item.id, "completed")}
                    style={[styles.actionBtn, styles.actionPrimary]}
                  >
                    <Feather name="award" size={14} color="#fff" />
                    <Text style={[styles.actionText, { color: "#fff" }]}>Tamamla</Text>
                  </Pressable>
                ) : null}

                {item.status === "pending" && user?.role === "client" ? (
                  <Pressable
                    onPress={() => updateStatus(item.id, "cancelled")}
                    style={[styles.actionBtn, styles.actionDanger]}
                  >
                    <Feather name="x" size={14} color={colors.error} />
                    <Text style={[styles.actionText, { color: colors.error }]}>İptal Et</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </Animated.View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="calendar" size={32} color={colors.textTertiary} />
            <Text style={styles.emptyTitle}>Henüz randevu yok</Text>
            <Text style={styles.emptySub}>
              {user?.role === "client"
                ? "Anasayfa veya Avukat Ara sekmesinden randevu oluşturabilirsin."
                : "Müvekkillerden randevu talebi geldikçe burada görünecek."}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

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
  headerWrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.md },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    padding: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: "flex-start",
  },
  segItem: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: radii.pill },
  segItemActive: { backgroundColor: colors.textPrimary },
  segText: { ...typography.body2Bold, color: colors.textSecondary },
  segTextActive: { color: "#fff" },
  card: {
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surface },
  avatarFallback: { alignItems: "center", justifyContent: "center" },
  name: { ...typography.body2Bold, color: colors.textPrimary, fontSize: 16 },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  typeRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  typeText: { ...typography.caption, color: colors.textSecondary },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  statusText: { color: "#fff", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  feeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  feeLabel: { ...typography.caption, color: colors.textTertiary },
  feeValue: { ...typography.h4, color: colors.primary },
  actions: { flexDirection: "row", gap: 8, marginTop: spacing.sm, flexWrap: "wrap" },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  actionGhost: { backgroundColor: colors.surface, borderColor: colors.border },
  actionPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  actionDanger: { backgroundColor: "#fff", borderColor: colors.error },
  actionText: { ...typography.body2Bold, color: colors.textPrimary },
  empty: { alignItems: "center", padding: spacing.xl, paddingTop: spacing.xxl },
  emptyTitle: { ...typography.h4, color: colors.textPrimary, marginTop: spacing.md },
  emptySub: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.sm,
    maxWidth: 280,
  },
});

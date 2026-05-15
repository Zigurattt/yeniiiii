import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, Notif } from "@/src/api";
import { colors, radii, spacing, typography } from "@/src/theme";

const ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  appointment: "calendar",
  message: "message-circle",
  payment: "credit-card",
};

export default function Notifications() {
  const router = useRouter();
  const [items, setItems] = useState<Notif[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await api<Notif[]>("/notifications");
      setItems(data);
      await api("/notifications/mark-read", { method: "POST" });
    } catch (e) {
      console.warn(e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="notif-back-btn">
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Bildirimler</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ padding: spacing.lg }}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 50)}>
            <View style={[styles.card, !item.read && styles.cardUnread]}>
              <View style={styles.iconWrap}>
                <Feather
                  name={ICONS[item.type] ?? "bell"}
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.body}>{item.body}</Text>
                <Text style={styles.time}>
                  {new Date(item.created_at).toLocaleString("tr-TR", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="bell-off" size={32} color={colors.textTertiary} />
            <Text style={styles.emptyTitle}>Henüz bildirim yok</Text>
            <Text style={styles.emptySub}>
              Randevu, mesaj ve hatırlatmalar burada görünecek.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { ...typography.h3, color: colors.textPrimary, flex: 1, textAlign: "center" },
  card: {
    flexDirection: "row",
    gap: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: 10,
  },
  cardUnread: { backgroundColor: "rgba(122,31,43,0.04)", borderColor: "rgba(122,31,43,0.16)" },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...typography.body2Bold, color: colors.textPrimary, fontSize: 15 },
  body: { ...typography.body2, color: colors.textSecondary, marginTop: 2 },
  time: { ...typography.caption, color: colors.textTertiary, marginTop: 6 },
  empty: { alignItems: "center", padding: spacing.xl, paddingTop: spacing.xxxl },
  emptyTitle: { ...typography.h4, color: colors.textPrimary, marginTop: spacing.md },
  emptySub: { ...typography.body2, color: colors.textSecondary, marginTop: 4, maxWidth: 280, textAlign: "center" },
});

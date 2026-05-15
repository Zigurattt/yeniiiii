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
import { api, ConversationSummary } from "@/src/api";
import { colors, radii, spacing, typography } from "@/src/theme";

export default function MessagesScreen() {
  const router = useRouter();
  const [convs, setConvs] = useState<ConversationSummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<ConversationSummary[]>("/conversations");
      setConvs(data);
    } catch (e) {
      console.warn(e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.headerWrap}>
        <Text style={styles.title}>Mesajlar</Text>
      </View>

      <FlatList
        data={convs}
        keyExtractor={(c) => c.user_id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={{ paddingBottom: spacing.lg }}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 60)}>
            <Pressable
              style={styles.item}
              onPress={() =>
                router.push({
                  pathname: "/chat/[id]",
                  params: { id: item.user_id, name: item.full_name },
                })
              }
              testID={`conv-${item.user_id}`}
            >
              {item.avatar_url ? (
                <Image source={{ uri: item.avatar_url }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Feather name="user" size={22} color={colors.textTertiary} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <View style={styles.rowTop}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.full_name}
                  </Text>
                  <Text style={styles.time}>
                    {item.last_at
                      ? new Date(item.last_at).toLocaleString("tr-TR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}
                  </Text>
                </View>
                <View style={styles.rowBottom}>
                  <Text
                    style={[styles.preview, item.unread > 0 && styles.previewBold]}
                    numberOfLines={1}
                  >
                    {item.last_message ?? "Mesaj yok"}
                  </Text>
                  {item.unread > 0 ? (
                    <View style={styles.unread}>
                      <Text style={styles.unreadText}>{item.unread}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Pressable>
          </Animated.View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="message-circle" size={32} color={colors.textTertiary} />
            <Text style={styles.emptyTitle}>Henüz mesaj yok</Text>
            <Text style={styles.emptySub}>
              Avukatına ulaş, randevu öncesi sorularını sor.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  headerWrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md },
  title: { ...typography.h2, color: colors.textPrimary },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface },
  avatarFallback: { alignItems: "center", justifyContent: "center" },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 2,
  },
  name: { ...typography.body2Bold, color: colors.textPrimary, fontSize: 16 },
  time: { ...typography.caption, color: colors.textTertiary },
  preview: { ...typography.body2, color: colors.textSecondary, flex: 1, marginRight: 8 },
  previewBold: { color: colors.textPrimary, fontFamily: "Inter_600SemiBold" },
  unread: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: { color: "#fff", fontSize: 11, fontFamily: "Inter_700Bold" },
  empty: { alignItems: "center", padding: spacing.xl, paddingTop: spacing.xxl },
  emptyTitle: { ...typography.h4, color: colors.textPrimary, marginTop: spacing.md },
  emptySub: { ...typography.body2, color: colors.textSecondary, marginTop: 4, maxWidth: 260 },
  // silence unused
  _unused: { ...typography.body1, borderRadius: radii.none },
});

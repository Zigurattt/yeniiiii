import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { fetchTemplates, LegalTemplateSummary } from "@/src/legalTemplates";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

const PAGE_SIZE = 30;

const MODE_COLORS: Record<string, string> = {
  ai: "#7A1F2B",
  form: "#1E40AF",
  upload: "#0E7C66",
};

export default function SpecTemplatesScreen() {
  const router = useRouter();
  const { spec } = useLocalSearchParams<{ spec: string }>();
  const specName = String(spec ?? "");
  const [items, setItems] = useState<LegalTemplateSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");

  const load = useCallback(
    async (resetOffset = 0, searchValue?: string) => {
      const searching = (searchValue ?? appliedQ).length > 0;
      if (resetOffset === 0) setLoading(true);
      else setLoadingMore(true);
      try {
        const r = await fetchTemplates({
          spec: specName,
          q: searchValue ?? appliedQ,
          offset: resetOffset,
          limit: PAGE_SIZE,
        });
        setTotal(r.total);
        setItems((prev) => (resetOffset === 0 ? r.items : [...prev, ...r.items]));
        setOffset(resetOffset + r.items.length);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [specName, appliedQ],
  );

  useEffect(() => {
    load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specName, appliedQ]);

  const onSubmitSearch = () => setAppliedQ(q);

  const openTemplate = (t: LegalTemplateSummary) => {
    // Mode "ai" or "form": jump to AI petition prefilled. "upload": informational.
    router.push({
      pathname: "/ai/petition",
      params: { template: t.title, _templateId: t.id, _spec: specName },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          testID="spec-templates-back"
        >
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{specName}</Text>
          <Text style={styles.subtitle}>
            {total.toLocaleString("tr-TR")} şablon{appliedQ ? ` • "${appliedQ}"` : ""}
          </Text>
        </View>
      </View>

      <View style={styles.searchBar}>
        <Feather name="search" size={16} color={colors.textTertiary} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={onSubmitSearch}
          placeholder="Şablon başlığında ara…"
          placeholderTextColor={colors.textTertiary}
          style={styles.searchInput}
          returnKeyType="search"
          testID="spec-search-input"
        />
        {q.length > 0 && (
          <Pressable onPress={() => { setQ(""); setAppliedQ(""); }} hitSlop={8}>
            <Feather name="x" size={14} color={colors.textTertiary} />
          </Pressable>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (!loadingMore && offset < total) load(offset);
          }}
          renderItem={({ item, index }) => {
            const modeColor = MODE_COLORS[item.productionMode] ?? colors.textTertiary;
            return (
              <Animated.View entering={FadeInDown.delay((index % PAGE_SIZE) * 15)}>
                <Pressable
                  onPress={() => openTemplate(item)}
                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
                  testID={`tpl-${item.id}`}
                >
                  <View style={[styles.iconBubble, { backgroundColor: modeColor + "1A" }]}>
                    <Feather name="file-text" size={16} color={modeColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tplTitle} numberOfLines={2}>{item.title}</Text>
                    <View style={styles.metaRow}>
                      <View style={[styles.modePill, { backgroundColor: modeColor }]}>
                        <Text style={styles.modeText}>
                          {item.productionMode === "ai" ? "AI" : item.productionMode === "form" ? "FORM" : "YÜKLE"}
                        </Text>
                      </View>
                      <Text style={styles.metaText}>{item.category}</Text>
                      {item.sectionsCount > 0 && (
                        <Text style={styles.metaText}>• {item.sectionsCount} bölüm</Text>
                      )}
                    </View>
                  </View>
                  <Feather name="chevron-right" size={16} color={colors.textTertiary} />
                </Pressable>
              </Animated.View>
            );
          }}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
            ) : offset < total ? (
              <Text style={styles.footerText}>Daha fazla yüklenecek…</Text>
            ) : (
              <Text style={styles.footerText}>Tüm şablonlar yüklendi.</Text>
            )
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="search" size={32} color={colors.textTertiary} />
              <Text style={styles.emptyText}>Sonuç bulunamadı.</Text>
            </View>
          }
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
  title: { ...typography.h4, color: colors.textPrimary },
  subtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surface,
    margin: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, ...typography.body2, color: colors.textPrimary },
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
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  tplTitle: { ...typography.body2Bold, color: colors.textPrimary, lineHeight: 18 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6, flexWrap: "wrap" },
  modePill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  modeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  metaText: { ...typography.caption, color: colors.textSecondary, fontSize: 11 },
  footerText: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: "center",
    marginVertical: 24,
  },
  empty: { padding: spacing.xxl, alignItems: "center", gap: spacing.sm },
  emptyText: { ...typography.body2, color: colors.textTertiary },
});

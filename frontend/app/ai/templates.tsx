import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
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
import { fetchSpecializations, LegalSpecialization } from "@/src/legalTemplates";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

const SPEC_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  "Ceza Hukuku": "shield",
  "İdare Hukuku": "briefcase",
  "İcra ve İflas Hukuku": "alert-circle",
  "Vergi Hukuku": "dollar-sign",
  "İş Hukuku": "briefcase",
  "İnşaat Hukuku": "tool",
  "Tüketici Hukuku": "shopping-bag",
  "Gayrimenkul Hukuku": "home",
  "Ticaret Hukuku": "trending-up",
  "Miras Hukuku": "users",
  "Aile Hukuku": "heart",
  "Sigorta Hukuku": "umbrella",
  "Bilişim Hukuku": "monitor",
  "Kira Hukuku": "key",
  "Sağlık Hukuku": "activity",
  "Spor Hukuku": "award",
  "Çevre Hukuku": "feather",
  "Borçlar Hukuku": "file-text",
  KVKK: "shield",
  "Fikri Mülkiyet Hukuku": "edit-3",
  "Genel Usul": "book",
  "Arabuluculuk": "users",
};

export default function TemplatesScreen() {
  const router = useRouter();
  const [specs, setSpecs] = useState<LegalSpecialization[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const r = await fetchSpecializations();
        setSpecs(r);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = q
    ? specs.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
    : specs;
  const total = specs.reduce((s, x) => s + x.count, 0);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          testID="templates-back-btn"
        >
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Dilekçe Şablonları</Text>
          <Text style={styles.subtitle}>
            {total.toLocaleString("tr-TR")} hazır şablon • {specs.length} hukuk alanı
          </Text>
        </View>
      </View>

      <View style={styles.searchBar}>
        <Feather name="search" size={16} color={colors.textTertiary} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Hukuk alanı ara…"
          placeholderTextColor={colors.textTertiary}
          style={styles.searchInput}
          testID="templates-search-input"
        />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(s) => s.name}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 30)}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/ai/templates/[spec]",
                    params: { spec: item.name },
                  })
                }
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
                testID={`spec-${item.name}`}
              >
                <View style={styles.iconBubble}>
                  <Feather
                    name={SPEC_ICONS[item.name] ?? "file-text"}
                    size={18}
                    color={colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.specName}>{item.name}</Text>
                  <Text style={styles.specCount}>
                    {item.count.toLocaleString("tr-TR")} şablon
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.textTertiary} />
              </Pressable>
            </Animated.View>
          )}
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
  subtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surface,
    margin: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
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
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  specName: { ...typography.body2Bold, color: colors.textPrimary },
  specCount: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
});

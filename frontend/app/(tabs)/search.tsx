import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, Lawyer } from "@/src/api";
import { useAuth } from "@/src/auth";
import { LawyerCard } from "@/src/components/LawyerCard";
import { colors, radii, spacing, typography } from "@/src/theme";

const CITIES = ["Tümü", "İstanbul", "Ankara", "İzmir", "Bursa", "Antalya"];
const SPECS = [
  "Tümü",
  "Aile Hukuku",
  "Ceza Hukuku",
  "İş Hukuku",
  "Ticaret Hukuku",
  "Gayrimenkul Hukuku",
  "Tüketici Hukuku",
  "Fikri Mülkiyet",
  "Vergi Hukuku",
];
type SortKey = "rating" | "price_asc" | "price_desc";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "rating", label: "En Yüksek Puan" },
  { key: "price_asc", label: "Ücret ↑" },
  { key: "price_desc", label: "Ücret ↓" },
];

export default function Search() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ spec?: string }>();

  const [q, setQ] = useState("");
  const [city, setCity] = useState<string>("Tümü");
  const [spec, setSpec] = useState<string>(params.spec ?? "Tümü");
  const [sort, setSort] = useState<SortKey>("rating");
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q) sp.set("q", q);
      if (city && city !== "Tümü") sp.set("city", city);
      if (spec && spec !== "Tümü") sp.set("specialization", spec);
      sp.set("sort", sort);
      const data = await api<Lawyer[]>(`/lawyers?${sp.toString()}`);
      setLawyers(data);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, [q, city, spec, sort]);

  useEffect(() => {
    load();
  }, [load]);

  if (user?.role === "lawyer") {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.lawyerEmpty}>
          <Feather name="users" size={32} color={colors.textTertiary} />
          <Text style={styles.lawyerEmptyTitle}>Müvekkillerin</Text>
          <Text style={styles.lawyerEmptySub}>
            Randevu talebi alan müvekkillerin Randevular sekmesinde görünür.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.headerWrap}>
        <Text style={styles.title}>Avukat Ara</Text>
        <View style={styles.searchBar}>
          <Feather name="search" size={18} color={colors.textTertiary} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="İsim, alan veya anahtar kelime…"
            placeholderTextColor={colors.textTertiary}
            style={styles.searchInput}
            testID="search-input"
            returnKeyType="search"
          />
          {q ? (
            <Pressable onPress={() => setQ("")}>
              <Feather name="x-circle" size={18} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {CITIES.map((c) => (
          <Chip
            key={c}
            label={c}
            active={city === c}
            onPress={() => setCity(c)}
            testID={`city-${c}`}
          />
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {SPECS.map((s) => (
          <Chip
            key={s}
            label={s}
            active={spec === s}
            onPress={() => setSpec(s)}
            testID={`spec-${s}`}
          />
        ))}
      </ScrollView>

      <View style={styles.sortRow}>
        <Text style={styles.resultText}>
          {loading ? "Yükleniyor…" : `${lawyers.length} avukat bulundu`}
        </Text>
        <View style={styles.sortGroup}>
          {SORTS.map((s) => (
            <Pressable
              key={s.key}
              onPress={() => setSort(s.key)}
              style={[styles.sortChip, sort === s.key && styles.sortChipActive]}
              testID={`sort-${s.key}`}
            >
              <Text style={[styles.sortText, sort === s.key && styles.sortTextActive]}>
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={lawyers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingTop: 0 }}
        renderItem={({ item, index }) => (
          <LawyerCard
            lawyer={item}
            index={index}
            onPress={() => router.push({ pathname: "/lawyer/[id]", params: { id: item.id } })}
            testID={`search-lawyer-${item.id}`}
          />
        )}
        ListEmptyComponent={
          !loading ? (
            <Animated.View entering={FadeInDown} style={styles.empty}>
              <Feather name="search" size={32} color={colors.textTertiary} />
              <Text style={styles.emptyTitle}>Sonuç bulunamadı</Text>
              <Text style={styles.emptySub}>Filtreleri değiştirmeyi dene.</Text>
            </Animated.View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const Chip: React.FC<{
  label: string;
  active: boolean;
  onPress: () => void;
  testID?: string;
}> = ({ label, active, onPress, testID }) => (
  <Pressable
    onPress={onPress}
    style={[styles.chip, active && styles.chipActive]}
    testID={testID}
  >
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  headerWrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.md },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    ...typography.body1,
    color: colors.textPrimary,
    paddingVertical: 0,
    fontFamily: "Inter_400Regular",
  },
  filterRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.body2Bold, color: colors.textSecondary },
  chipTextActive: { color: "#fff" },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  resultText: { ...typography.caption, color: colors.textSecondary },
  sortGroup: { flexDirection: "row", gap: 6 },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
  },
  sortChipActive: { backgroundColor: colors.textPrimary },
  sortText: { ...typography.caption, color: colors.textSecondary },
  sortTextActive: { color: "#fff", fontFamily: "Inter_600SemiBold" },
  empty: { alignItems: "center", padding: spacing.xl },
  emptyTitle: { ...typography.h4, color: colors.textPrimary, marginTop: spacing.sm },
  emptySub: { ...typography.body2, color: colors.textSecondary, marginTop: 4 },
  lawyerEmpty: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  lawyerEmptyTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md },
  lawyerEmptySub: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.sm,
    maxWidth: 280,
  },
});

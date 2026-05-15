import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

// Placeholder Payments screen for clients showing past payments (mock).
const PAYMENTS = [
  { id: "p1", lawyer: "Av. Zeynep Kaya", amount: 2500, for: "İlk görüşme", date: "01 May 2026", status: "Başarılı" },
  { id: "p2", lawyer: "Av. Burak Şahin", amount: 4000, for: "Dava vekaleti", date: "15 Nis 2026", status: "Başarılı" },
];

export default function Payments() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Ödeme Geçmişim</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        {PAYMENTS.map((p) => (
          <View key={p.id} style={styles.card}>
            <View style={styles.iconWrap}>
              <Feather name="credit-card" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.lawyer}>{p.lawyer}</Text>
              <Text style={styles.meta}>{p.for} • {p.date}</Text>
            </View>
            <Text style={styles.amount}>₺{p.amount.toLocaleString("tr-TR")}</Text>
          </View>
        ))}
        <Text style={styles.note}>Gerçek ödemeler Iyzico sandbox ile çalışır.</Text>
      </ScrollView>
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
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  lawyer: { ...typography.body2Bold, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  amount: { ...typography.body1, color: colors.primary, fontFamily: "Inter_600SemiBold" },
  note: { ...typography.caption, color: colors.textTertiary, textAlign: "center", marginTop: spacing.md },
});

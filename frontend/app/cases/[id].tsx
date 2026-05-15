import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, Case } from "@/src/api";
import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

export default function CaseDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isDemo } = useAuth();
  const [c, setC] = useState<Case | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        if (isDemo) {
          setC({
            id: String(id),
            title: "Demo Davası: Yılmaz vs ABC",
            case_type: "İş Hukuku",
            description: "Demo veri. Bu örnek bir dava kartıdır.",
            status: "open",
            lawyer_name: "Av. Demo Hesap",
            client_name: "Ahmet Yılmaz",
            court: "İstanbul 7. İş Mahkemesi",
            case_number: "2026/12345",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            next_hearing_at: new Date(Date.now() + 7 * 86400000).toISOString(),
          } as any);
        } else {
          const r = await api<Case>(`/cases/${id}`);
          setC(r);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isDemo]);

  if (loading)
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );

  if (!c)
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.notFound}>
          <Feather name="alert-circle" size={32} color={colors.textTertiary} />
          <Text>Dava bulunamadı</Text>
        </View>
      </SafeAreaView>
    );

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{c.case_type}</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Text style={styles.title}>{c.title}</Text>
        <View style={styles.statusPill}>
          <Text style={styles.statusText}>{c.status.toUpperCase()}</Text>
        </View>

        {c.description ? <Text style={styles.body}>{c.description}</Text> : null}

        <View style={styles.infoCard}>
          <Row label="Müvekkil" value={c.client_name || "—"} icon="user" />
          <Row label="Avukat" value={c.lawyer_name || "—"} icon="briefcase" />
          <Row label="Mahkeme" value={c.court || "—"} icon="home" />
          <Row label="Esas No" value={c.case_number || "—"} icon="hash" />
          {c.next_hearing_at ? (
            <Row
              label="Sonraki Duruşma"
              value={new Date(c.next_hearing_at).toLocaleString("tr-TR")}
              icon="calendar"
            />
          ) : null}
          <Row
            label="Açılış"
            value={new Date(c.created_at).toLocaleDateString("tr-TR")}
            icon="clock"
          />
        </View>

        <View style={{ flexDirection: "row", gap: 8, marginTop: spacing.lg }}>
          <Button
            label="Dilekçe Oluştur"
            onPress={() =>
              router.push({ pathname: "/ai/petition", params: { template: c.case_type } })
            }
            fullWidth
            testID="case-petition-btn"
          />
        </View>
        <Button
          label="Sözleşme Analizi"
          variant="secondary"
          onPress={() => router.push("/ai/contract")}
          fullWidth
          style={{ marginTop: 8 }}
          testID="case-contract-btn"
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const Row: React.FC<{ label: string; value: string; icon: keyof typeof Feather.glyphMap }> = ({
  label,
  value,
  icon,
}) => (
  <View style={styles.row}>
    <Feather name={icon} size={14} color={colors.textTertiary} />
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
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
  headerTitle: { ...typography.body2Bold, color: colors.primary, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 1 },
  title: { ...typography.h1, color: colors.textPrimary },
  statusPill: {
    alignSelf: "flex-start",
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    marginTop: spacing.sm,
  },
  statusText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 1 },
  body: { ...typography.body1, color: colors.textPrimary, marginTop: spacing.md },
  infoCard: {
    marginTop: spacing.lg,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 12,
    ...shadows.sm,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowLabel: { ...typography.body2, color: colors.textSecondary, width: 110 },
  rowValue: { ...typography.body2Bold, color: colors.textPrimary, flex: 1 },
});

import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, SubscriptionPackage } from "@/src/api";
import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

export default function SubscriptionScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await api<SubscriptionPackage[]>("/subscriptions/packages");
        setPackages(r);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const subscribe = (pkg: SubscriptionPackage) => {
    if (pkg.price === 0) {
      router.replace("/(tabs)/profile");
      return;
    }
    router.push({
      pathname: "/checkout",
      params: {
        amount: String(pkg.price),
        title: `${pkg.name} Paketi`,
        purpose: "subscription",
        item_name: pkg.name,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="sub-back">
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.overline}>Abonelik</Text>
        <Text style={styles.title}>Sana Uygun Paketi Seç</Text>
        <Text style={styles.subtitle}>
          AI araçlarımızdan sınırsız faydalan, müvekkillerine premium deneyim sun.
        </Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
            {packages.map((p, idx) => (
              <Animated.View key={p.id} entering={FadeInDown.delay(idx * 80)}>
                <View
                  style={[
                    styles.card,
                    p.popular && { borderColor: colors.primary, borderWidth: 2 },
                  ]}
                >
                  {p.popular ? (
                    <View style={styles.popularPill}>
                      <Text style={styles.popularText}>EN POPÜLER</Text>
                    </View>
                  ) : null}
                  <Text style={styles.pkgName}>{p.name}</Text>
                  <View style={styles.priceRow}>
                    <Text style={styles.price}>₺{p.price.toLocaleString("tr-TR")}</Text>
                    <Text style={styles.period}>/{p.period}</Text>
                  </View>
                  <View style={{ marginTop: spacing.md, gap: 8 }}>
                    {p.features.map((f) => (
                      <View key={f} style={styles.featureRow}>
                        <Feather name="check" size={16} color={colors.success} />
                        <Text style={styles.featureText}>{f}</Text>
                      </View>
                    ))}
                  </View>
                  <Button
                    label={p.price === 0 ? "Mevcut Plan" : `Şimdi Aboneliği Başlat`}
                    onPress={() => subscribe(p)}
                    fullWidth
                    testID={`sub-${p.id}-btn`}
                    style={{ marginTop: spacing.lg }}
                  />
                </View>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  overline: { ...typography.overline, color: colors.primary },
  title: { ...typography.h1, color: colors.textPrimary, marginTop: 6 },
  subtitle: { ...typography.body1, color: colors.textSecondary, marginTop: spacing.sm },
  card: {
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.sm,
  },
  popularPill: {
    position: "absolute",
    top: -10,
    right: 16,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  popularText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 1 },
  pkgName: { ...typography.h3, color: colors.textPrimary },
  priceRow: { flexDirection: "row", alignItems: "baseline", marginTop: 4, gap: 4 },
  price: { ...typography.h1, color: colors.textPrimary, fontSize: 36, lineHeight: 40 },
  period: { ...typography.body2, color: colors.textSecondary },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  featureText: { ...typography.body2, color: colors.textPrimary },
});

import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { getBiometricCapability } from "@/src/biometric";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type MenuItem = {
  key: string;
  icon: keyof typeof Feather.glyphMap;
  label: string;
  href?: string;
  badge?: string;
};

export default function Profile() {
  const { user, signOut, isDemo, biometricEnabled, enableBiometric } = useAuth();
  const router = useRouter();
  const [bioLabel, setBioLabel] = useState("Biyometrik Giriş");
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      const c = await getBiometricCapability();
      setBioLabel(c.primaryLabel || "Biyometrik Giriş");
      setBioAvailable(c.hardware && c.enrolled);
    })();
  }, []);

  const isLawyer = user?.role === "lawyer";
  const lawyerOnly: MenuItem[] = isLawyer
    ? [
        { key: "clients", icon: "users", label: "Müvekkillerim", href: "/clients" },
        { key: "cases", icon: "folder", label: "Davalarım", href: "/cases" },
        { key: "hearings", icon: "calendar", label: "Duruşmalar & Süreler", href: "/hearings" },
        { key: "services", icon: "package", label: "Hizmet Kataloğum", href: "/services" },
        { key: "availability", icon: "clock", label: "Müsaitlik", href: "/availability" },
        { key: "ai", icon: "cpu", label: "AI Hukuki Araçlar", href: "/ai" },
        { key: "templates", icon: "layers", label: "Dilekçe Şablonları (39k+)", href: "/ai/templates" },
        { key: "earnings", icon: "trending-up", label: "Gelir & Hakediş", href: "/finance" },
        { key: "subscription", icon: "package", label: "Abonelik & Paketler", href: "/subscription" },
        { key: "verification", icon: "shield", label: "Baro Sicil Doğrulama", href: "/verification", badge: user?.verified === false || (user as any)?.demo_mode ? "Gerekli" : undefined },
      ]
    : [];
  const clientOnly: MenuItem[] = !isLawyer
    ? [
        { key: "cases", icon: "folder", label: "Davalarım", href: "/cases" },
        { key: "saved", icon: "bookmark", label: "Kayıtlı Avukatlar" },
        { key: "payments", icon: "credit-card", label: "Ödeme Geçmişim", href: "/payments" },
      ]
    : [];
  const common: MenuItem[] = [
    { key: "two-factor", icon: "lock", label: "İki Faktörlü Doğrulama", href: "/two-factor" },
    { key: "kvkk", icon: "shield", label: "KVKK & Gizlilik" },
    { key: "support", icon: "help-circle", label: "Yardım & Destek" },
    { key: "admin", icon: "settings", label: "Admin Paneli", href: "/admin" },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <View style={styles.headerWrap}>
          <Text style={styles.title}>Profil</Text>
          <Pressable
            onPress={() => router.push("/notifications")}
            style={styles.bellBtn}
            testID="profile-notifications-btn"
          >
            <Feather name="bell" size={18} color={colors.textPrimary} />
          </Pressable>
        </View>

        {isDemo && (
          <View style={styles.demoBanner} testID="demo-banner">
            <Feather name="eye" size={14} color="#fff" />
            <Text style={styles.demoBannerText}>
              Demo modunda geziyorsun. Tam erişim için hesap aç veya giriş yap.
            </Text>
          </View>
        )}

        <Animated.View entering={FadeInDown.delay(80)} style={styles.profileCard}>
          {user?.avatar_url ? (
            <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarText}>
                {(user?.full_name ?? "?")
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={styles.userName}>{user?.full_name ?? "Misafir"}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>

          <View style={styles.rolePill}>
            <Feather
              name={isLawyer ? "briefcase" : "user"}
              size={12}
              color="#fff"
            />
            <Text style={styles.rolePillText}>{isLawyer ? "Avukat" : "Müvekkil"}</Text>
          </View>
        </Animated.View>

        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.lg }}>
          {/* Biometric toggle */}
          {bioAvailable && (
            <View style={styles.menuItem}>
              <View style={styles.menuIconWrap}>
                <Feather name="unlock" size={18} color={colors.textPrimary} />
              </View>
              <Text style={styles.menuLabel}>{bioLabel}</Text>
              <Switch
                value={biometricEnabled}
                onValueChange={(v) => enableBiometric(v)}
                trackColor={{ false: "#E5E5E5", true: colors.primary }}
                thumbColor="#fff"
                testID="biometric-toggle"
              />
            </View>
          )}

          {[...lawyerOnly, ...clientOnly, ...common].map((m, idx) => (
            <Animated.View key={m.key} entering={FadeInDown.delay(100 + idx * 40)}>
              <Pressable
                onPress={() => m.href && router.push(m.href as any)}
                style={styles.menuItem}
                testID={`menu-${m.key}`}
              >
                <View style={styles.menuIconWrap}>
                  <Feather name={m.icon} size={18} color={colors.textPrimary} />
                </View>
                <Text style={styles.menuLabel}>{m.label}</Text>
                {m.badge ? (
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>{m.badge}</Text>
                  </View>
                ) : null}
                <Feather name="chevron-right" size={18} color={colors.textTertiary} />
              </Pressable>
            </Animated.View>
          ))}

          <Pressable
            onPress={async () => {
              await signOut();
              router.replace("/welcome");
            }}
            style={[styles.menuItem, { marginTop: spacing.md }]}
            testID="profile-logout-btn"
          >
            <View style={[styles.menuIconWrap, { backgroundColor: "rgba(176,0,32,0.08)" }]}>
              <Feather name="log-out" size={18} color={colors.error} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.error }]}>
              {isDemo ? "Demoyu Bitir" : "Çıkış Yap"}
            </Text>
            <Feather name="chevron-right" size={18} color={colors.textTertiary} />
          </Pressable>

          <Text style={styles.appVersion}>Avukatımdan v1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  headerWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  title: { ...typography.h2, color: colors.textPrimary },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.lg,
  },
  demoBannerText: { color: "#fff", flex: 1, ...typography.caption, lineHeight: 16 },
  profileCard: { alignItems: "center", paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.surface },
  avatarFallback: { alignItems: "center", justifyContent: "center", backgroundColor: colors.primary },
  avatarText: { color: "#fff", fontSize: 32, fontFamily: "CormorantGaramond_700Bold" },
  userName: { ...typography.h2, color: colors.textPrimary, marginTop: spacing.md },
  userEmail: { ...typography.body2, color: colors.textSecondary, marginTop: 4 },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.pill,
    marginTop: spacing.sm,
  },
  rolePillText: { color: "#fff", ...typography.caption, fontFamily: "Inter_600SemiBold" },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    marginBottom: 8,
    ...shadows.sm,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: { ...typography.body1, color: colors.textPrimary, flex: 1, fontFamily: "Inter_500Medium" },
  menuBadge: {
    backgroundColor: colors.warning,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  menuBadgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
  appVersion: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: "center",
    marginTop: spacing.lg,
  },
});

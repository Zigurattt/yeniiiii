import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/src/components/Button";
import { colors, motion, radii, spacing, typography } from "@/src/theme";
import { useAuth } from "@/src/auth";

const HERO_IMG =
  "https://images.unsplash.com/photo-1603796846097-bee99e4a601f?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80";

type Role = "client" | "lawyer";

export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { startDemo } = useAuth();
  const [role, setRole] = useState<Role>("client");
  const [demoLoading, setDemoLoading] = useState(false);

  const handleDemo = async () => {
    setDemoLoading(true);
    try {
      await startDemo(role);
      router.replace("/(tabs)/home");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Image source={{ uri: HERO_IMG }} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient
        colors={["rgba(0,0,0,0.25)", "rgba(0,0,0,0.55)", "rgba(0,0,0,0.92)"]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.top, { paddingTop: insets.top + spacing.xl }]}>
        <Animated.Text entering={FadeInUp.duration(700)} style={styles.brand}>
          Avukatımdan
        </Animated.Text>
        <Animated.Text
          entering={FadeInUp.delay(150).duration(700)}
          style={styles.tagline}
        >
          Hakkını teslim almak için doğru avukatı bul.
        </Animated.Text>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.lg }]}>
        <Animated.Text entering={FadeInDown.delay(250)} style={styles.sectionTitle}>
          Devam etmek için profilini seç
        </Animated.Text>

        <View style={styles.cards}>
          <RoleCard
            label="Müvekkilim"
            description="Avukat ara, randevu al, dava yönet"
            icon="user"
            selected={role === "client"}
            onPress={() => setRole("client")}
            testID="role-client"
            delay={350}
          />
          <RoleCard
            label="Avukatım"
            description="Müvekkil bul, dava yönet, AI araçlar"
            icon="briefcase"
            selected={role === "lawyer"}
            onPress={() => setRole("lawyer")}
            testID="role-lawyer"
            delay={450}
          />
        </View>

        <Animated.View entering={FadeInDown.delay(550)} style={{ marginTop: spacing.lg }}>
          <Button
            label="Hesap Oluştur"
            fullWidth
            onPress={() => router.push({ pathname: "/register", params: { role } })}
            testID="welcome-register-btn"
          />

          <Pressable
            onPress={handleDemo}
            disabled={demoLoading}
            style={({ pressed }) => [styles.demoBtn, pressed && { opacity: 0.6 }]}
            testID="welcome-demo-btn"
          >
            <Feather name="eye" size={16} color="#fff" />
            <Text style={styles.demoBtnText}>
              {demoLoading ? "Yükleniyor…" : `Demo olarak ${role === "lawyer" ? "Avukat" : "Müvekkil"} gez`}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/login")}
            style={({ pressed }) => [styles.loginLink, pressed && { opacity: 0.6 }]}
            testID="welcome-login-btn"
          >
            <Text style={styles.loginText}>
              Zaten bir hesabın var mı? <Text style={styles.loginBold}>Giriş yap</Text>
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const RoleCard: React.FC<{
  label: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  selected: boolean;
  onPress: () => void;
  testID: string;
  delay: number;
}> = ({ label, description, icon, selected, onPress, testID, delay }) => {
  const scale = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View entering={FadeInDown.delay(delay)} style={{ flex: 1 }}>
      <Pressable
        onPress={onPress}
        onPressIn={() => (scale.value = withSpring(0.96, motion.spring))}
        onPressOut={() => (scale.value = withSpring(1, motion.spring))}
        testID={testID}
      >
        <Animated.View
          style={[
            styles.roleCard,
            selected && styles.roleCardSelected,
            aStyle,
          ]}
        >
          <View style={[styles.iconWrap, selected && styles.iconWrapSelected]}>
            <Feather name={icon} size={20} color={selected ? "#fff" : colors.primary} />
          </View>
          <Text style={[styles.roleLabel, selected && { color: "#fff" }]}>{label}</Text>
          <Text style={[styles.roleDesc, selected && { color: "rgba(255,255,255,0.85)" }]}>
            {description}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  top: { paddingHorizontal: spacing.lg },
  brand: {
    ...typography.h1,
    color: "#fff",
    fontSize: 44,
    lineHeight: 48,
  },
  tagline: {
    ...typography.body1,
    color: "rgba(255,255,255,0.85)",
    marginTop: spacing.sm,
    maxWidth: 280,
  },
  bottom: {
    marginTop: "auto",
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    ...typography.overline,
    color: "rgba(255,255,255,0.7)",
    marginBottom: spacing.md,
  },
  cards: { flexDirection: "row", gap: spacing.sm },
  roleCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    minHeight: 140,
  },
  roleCardSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  iconWrapSelected: { backgroundColor: "rgba(255,255,255,0.18)" },
  roleLabel: { ...typography.h4, color: "#fff" },
  roleDesc: {
    ...typography.caption,
    color: "rgba(255,255,255,0.7)",
    marginTop: 4,
  },
  demoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  demoBtnText: { color: "#fff", ...typography.body2Bold },
  loginLink: { marginTop: spacing.md, alignItems: "center", paddingVertical: 8 },
  loginText: { color: "rgba(255,255,255,0.7)", ...typography.body2 },
  loginBold: { color: "#fff", fontFamily: "Inter_600SemiBold" },
});

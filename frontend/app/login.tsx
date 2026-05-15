import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { colors, spacing, typography } from "@/src/theme";

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("E-posta ve şifre zorunlu");
      return;
    }
    setLoading(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
      router.replace("/(tabs)/home");
    } catch (e: any) {
      setError(e.message || "Giriş başarısız");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            testID="login-back-btn"
          >
            <Feather name="chevron-left" size={22} color={colors.textPrimary} />
          </Pressable>

          <Animated.View entering={FadeInDown.duration(500)}>
            <Text style={styles.overline}>Tekrar Hoşgeldin</Text>
            <Text style={styles.title}>Giriş Yap</Text>
            <Text style={styles.subtitle}>
              Hesabına gir ve avukatınla iletişim kurmaya devam et.
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(150)} style={styles.form}>
            <Input
              label="E-posta"
              value={email}
              onChangeText={setEmail}
              placeholder="ornek@mail.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              testID="login-email-input"
            />
            <Input
              label="Şifre"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry
              testID="login-password-input"
              error={error}
            />

            <Button
              label="Giriş Yap"
              onPress={onSubmit}
              loading={loading}
              fullWidth
              testID="login-submit-btn"
              style={{ marginTop: spacing.sm }}
            />
          </Animated.View>

          <Pressable
            onPress={() => router.replace("/register")}
            style={styles.linkRow}
            testID="login-go-register-btn"
          >
            <Text style={styles.linkText}>
              Henüz üyeliğin yok mu? <Text style={styles.linkBold}>Kayıt ol</Text>
            </Text>
          </Pressable>

          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Demo Giriş</Text>
            <Text style={styles.demoText}>
              Seed avukat e-postası: <Text style={styles.demoMono}>elif.demir@avukatimdan.test</Text>
            </Text>
            <Text style={styles.demoText}>
              Şifre: <Text style={styles.demoMono}>test1234</Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: spacing.lg, flexGrow: 1 },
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
  subtitle: {
    ...typography.body1,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    maxWidth: 320,
  },
  form: { marginTop: spacing.xl },
  linkRow: { alignSelf: "center", marginTop: spacing.lg, padding: spacing.sm },
  linkText: { ...typography.body2, color: colors.textSecondary },
  linkBold: { color: colors.primary, fontFamily: "Inter_600SemiBold" },
  demoBox: {
    marginTop: "auto",
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  demoTitle: {
    ...typography.overline,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  demoText: { ...typography.body2, color: colors.textSecondary, lineHeight: 22 },
  demoMono: { fontFamily: "Inter_600SemiBold", color: colors.textPrimary },
});

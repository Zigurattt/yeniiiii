import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { colors, radii, spacing, typography } from "@/src/theme";

export default function Register() {
  const router = useRouter();
  const { signUp } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();
  const initialRole = params.role === "lawyer" ? "lawyer" : "client";

  const [role, setRole] = useState<"client" | "lawyer">(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError(null);
    if (!fullName.trim() || !email.trim() || !password) {
      setError("Tüm zorunlu alanları doldurun");
      return;
    }
    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalı");
      return;
    }
    setLoading(true);
    try {
      await signUp({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        password,
        role,
      });
      router.replace("/(tabs)/home");
    } catch (e: any) {
      setError(e.message || "Kayıt başarısız");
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
            testID="register-back-btn"
          >
            <Feather name="chevron-left" size={22} color={colors.textPrimary} />
          </Pressable>

          <Animated.View entering={FadeInDown.duration(500)}>
            <Text style={styles.overline}>Hoşgeldin</Text>
            <Text style={styles.title}>Hesap Oluştur</Text>
            <Text style={styles.subtitle}>
              Birkaç dakika içinde Avukatımdan ailesine katıl.
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(100)} style={styles.roleRow}>
            <Pressable
              onPress={() => setRole("client")}
              style={[styles.rolePill, role === "client" && styles.rolePillActive]}
              testID="register-role-client"
            >
              <Feather
                name="user"
                size={14}
                color={role === "client" ? "#fff" : colors.textSecondary}
              />
              <Text style={[styles.rolePillText, role === "client" && styles.rolePillTextActive]}>
                Müvekkilim
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setRole("lawyer")}
              style={[styles.rolePill, role === "lawyer" && styles.rolePillActive]}
              testID="register-role-lawyer"
            >
              <Feather
                name="briefcase"
                size={14}
                color={role === "lawyer" ? "#fff" : colors.textSecondary}
              />
              <Text style={[styles.rolePillText, role === "lawyer" && styles.rolePillTextActive]}>
                Avukatım
              </Text>
            </Pressable>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(180)} style={styles.form}>
            <Input
              label="Ad Soyad"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Ahmet Yılmaz"
              testID="register-name-input"
            />
            <Input
              label="E-posta"
              value={email}
              onChangeText={setEmail}
              placeholder="ornek@mail.com"
              keyboardType="email-address"
              autoCapitalize="none"
              testID="register-email-input"
            />
            <Input
              label="Telefon (opsiyonel)"
              value={phone}
              onChangeText={setPhone}
              placeholder="+90 5xx xxx xx xx"
              keyboardType="phone-pad"
              testID="register-phone-input"
            />
            <Input
              label="Şifre"
              value={password}
              onChangeText={setPassword}
              placeholder="En az 6 karakter"
              secureTextEntry
              testID="register-password-input"
              error={error}
            />

            <Button
              label="Hesap Oluştur"
              onPress={onSubmit}
              loading={loading}
              fullWidth
              testID="register-submit-btn"
              style={{ marginTop: spacing.sm }}
            />

            <Text style={styles.terms}>
              Devam ederek <Text style={styles.termsBold}>Kullanım Şartlarını</Text> ve{" "}
              <Text style={styles.termsBold}>Gizlilik Politikasını</Text> kabul etmiş olursun.
            </Text>
          </Animated.View>

          <Pressable
            onPress={() => router.replace("/login")}
            style={styles.linkRow}
            testID="register-go-login-btn"
          >
            <Text style={styles.linkText}>
              Zaten üye misin? <Text style={styles.linkBold}>Giriş yap</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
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
  },
  roleRow: { flexDirection: "row", gap: 10, marginTop: spacing.lg },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rolePillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  rolePillText: { ...typography.body2Bold, color: colors.textSecondary },
  rolePillTextActive: { color: "#fff" },
  form: { marginTop: spacing.lg },
  terms: { ...typography.caption, color: colors.textTertiary, marginTop: spacing.md },
  termsBold: { color: colors.textPrimary, fontFamily: "Inter_600SemiBold" },
  linkRow: { alignSelf: "center", marginTop: spacing.lg, padding: spacing.sm },
  linkText: { ...typography.body2, color: colors.textSecondary },
  linkBold: { color: colors.primary, fontFamily: "Inter_600SemiBold" },
});

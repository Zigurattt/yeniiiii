import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Status = { two_factor_enabled: boolean; two_factor_method?: string | null };

export default function TwoFactorScreen() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [status, setStatus] = useState<Status | null>(null);
  const [step, setStep] = useState<"start" | "verify">("start");
  const [otp, setOtp] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      if (isDemo) return;
      try {
        const s = await api<Status>("/2fa/status");
        setStatus(s);
      } catch {
        // ignore
      }
    })();
  }, [isDemo]);

  const onSendCode = async () => {
    if (isDemo) {
      Alert.alert("Demo Modu", "Demo modunda 2FA aktif edilemez.");
      return;
    }
    setLoading(true);
    try {
      const r = await api<any>("/2fa/enable", { method: "POST", body: { method: "email" } });
      setStep("verify");
      setDemoCode(r._demo_code ?? null);
      Alert.alert("Kod Gönderildi", `Doğrulama kodu ${r.destination_masked} adresine gönderildi.`);
    } catch (e: any) {
      Alert.alert("Hata", e.message);
    } finally {
      setLoading(false);
    }
  };

  const onVerify = async () => {
    if (!otp || otp.length !== 6) {
      Alert.alert("Geçersiz", "6 haneli kodu girin.");
      return;
    }
    setLoading(true);
    try {
      await api("/2fa/verify", { method: "POST", body: { code: otp } });
      const s = await api<Status>("/2fa/status");
      setStatus(s);
      setStep("start");
      setOtp("");
      Alert.alert("Başarılı", "İki faktörlü doğrulama açıldı.");
    } catch (e: any) {
      Alert.alert("Hata", e.message);
    } finally {
      setLoading(false);
    }
  };

  const onDisable = async () => {
    setLoading(true);
    try {
      await api("/2fa/disable", { method: "POST" });
      const s = await api<Status>("/2fa/status");
      setStatus(s);
    } catch (e: any) {
      Alert.alert("Hata", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} style={styles.backBtn} testID="2fa-back">
            <Feather name="chevron-left" size={22} color={colors.textPrimary} />
          </Pressable>

          <Text style={styles.overline}>Güvenlik</Text>
          <Text style={styles.title}>İki Faktörlü Doğrulama</Text>
          <Text style={styles.subtitle}>
            Hesabını ekstra güvenlik katmanıyla koru. Giriş yaparken e-posta üzerinden
            tek kullanımlık kod alırsın.
          </Text>

          {status?.two_factor_enabled ? (
            <View style={styles.statusBox}>
              <Feather name="check-circle" size={24} color={colors.success} />
              <Text style={styles.statusTitle}>2FA Aktif</Text>
              <Text style={styles.statusText}>Yöntem: {status.two_factor_method ?? "email"}</Text>
              <Button
                label="2FA'yı Kapat"
                onPress={onDisable}
                loading={loading}
                fullWidth
                testID="2fa-disable-btn"
                style={{ marginTop: spacing.md, backgroundColor: colors.error }}
              />
            </View>
          ) : step === "start" ? (
            <View style={styles.box}>
              <View style={styles.iconBubble}>
                <Feather name="mail" size={20} color={colors.primary} />
              </View>
              <Text style={styles.boxTitle}>E-posta ile Doğrulama</Text>
              <Text style={styles.boxText}>
                Her girişte hesabına bağlı e-posta adresine 6 haneli kod gönderilir.
              </Text>
              <Button
                label="Kodu Gönder"
                onPress={onSendCode}
                loading={loading}
                fullWidth
                testID="2fa-send-btn"
                style={{ marginTop: spacing.md }}
              />
            </View>
          ) : (
            <View style={styles.box}>
              <View style={styles.iconBubble}>
                <Feather name="key" size={20} color={colors.primary} />
              </View>
              <Text style={styles.boxTitle}>Kodu Gir</Text>
              <Text style={styles.boxText}>
                E-postana gönderilen 6 haneli kodu aşağıya gir.
              </Text>
              {demoCode ? (
                <View style={styles.demoCodeBox}>
                  <Text style={styles.demoCodeLabel}>Sandbox Test Kodu</Text>
                  <Text style={styles.demoCodeValue}>{demoCode}</Text>
                </View>
              ) : null}
              <Input
                label="6 Haneli Kod"
                value={otp}
                onChangeText={setOtp}
                placeholder="000000"
                keyboardType="number-pad"
                maxLength={6}
                testID="2fa-otp-input"
              />
              <Button
                label="Doğrula"
                onPress={onVerify}
                loading={loading}
                fullWidth
                testID="2fa-verify-btn"
                style={{ marginTop: spacing.md }}
              />
            </View>
          )}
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
  subtitle: { ...typography.body1, color: colors.textSecondary, marginTop: spacing.sm, maxWidth: 360 },
  box: {
    marginTop: spacing.lg,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.sm,
  },
  iconBubble: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  boxTitle: { ...typography.h3, color: colors.textPrimary },
  boxText: { ...typography.body2, color: colors.textSecondary, marginTop: 6 },
  statusBox: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.success,
    backgroundColor: colors.surface,
  },
  statusTitle: { ...typography.h4, color: colors.success, marginTop: spacing.sm },
  statusText: { ...typography.body2, color: colors.textSecondary, marginTop: 4 },
  demoCodeBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: "#FFF8E1",
    borderWidth: 1,
    borderColor: "#F0C36D",
  },
  demoCodeLabel: { ...typography.caption, color: "#9A6B00" },
  demoCodeValue: {
    ...typography.h2,
    color: "#9A6B00",
    letterSpacing: 6,
    textAlign: "center",
    marginTop: 4,
  },
});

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
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, Verification } from "@/src/api";
import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { colors, radii, spacing, typography } from "@/src/theme";

export default function VerificationScreen() {
  const router = useRouter();
  const { user, isDemo } = useAuth();
  const [barNumber, setBarNumber] = useState("");
  const [barCity, setBarCity] = useState("");
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [idNumber, setIdNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [existing, setExisting] = useState<Verification | null>(null);

  useEffect(() => {
    if (isDemo) return;
    (async () => {
      try {
        const r = await api<Verification | null>("/verification/me");
        setExisting(r);
      } catch {
        // ignore
      }
    })();
  }, [isDemo]);

  const submit = async () => {
    if (!barNumber || !barCity || !fullName || !phone) {
      Alert.alert("Eksik bilgi", "Tüm zorunlu alanları doldurun.");
      return;
    }
    if (isDemo) {
      Alert.alert(
        "Demo Modu",
        "Demo modunda gerçek doğrulama yapılamaz. Önce normal hesap oluşturun.",
      );
      return;
    }
    setLoading(true);
    try {
      const r = await api<Verification>("/verification/submit", {
        method: "POST",
        body: {
          bar_number: barNumber,
          bar_city: barCity,
          full_name: fullName,
          phone,
          id_number: idNumber || undefined,
          notes: notes || undefined,
        },
      });
      setExisting(r);
      Alert.alert("Başarılı", "Doğrulama talebiniz alındı. İnceleme süresi 24-48 saattir.");
    } catch (e: any) {
      Alert.alert("Hata", e.message);
    } finally {
      setLoading(false);
    }
  };

  const statusColor = (s: string) =>
    s === "approved" ? colors.success : s === "rejected" ? colors.error : colors.warning;
  const statusLabel = (s: string) =>
    s === "approved" ? "Onaylandı" : s === "rejected" ? "Reddedildi" : "İncelemede";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            testID="verification-back"
          >
            <Feather name="chevron-left" size={22} color={colors.textPrimary} />
          </Pressable>

          <Animated.View entering={FadeInDown}>
            <Text style={styles.overline}>Baro Sicil Doğrulama</Text>
            <Text style={styles.title}>Avukat Doğrulama</Text>
            <Text style={styles.subtitle}>
              Profilinizi gerçek bir avukat olarak doğrulayın. Onay sonrası demo modunuz
              kalkar ve müvekkillere görünür olursunuz.
            </Text>
          </Animated.View>

          {existing ? (
            <View style={[styles.statusBox, { borderColor: statusColor(existing.status) }]}>
              <View style={styles.statusRow}>
                <Feather
                  name={
                    existing.status === "approved"
                      ? "check-circle"
                      : existing.status === "rejected"
                      ? "x-circle"
                      : "clock"
                  }
                  size={20}
                  color={statusColor(existing.status)}
                />
                <Text style={[styles.statusTitle, { color: statusColor(existing.status) }]}>
                  {statusLabel(existing.status)}
                </Text>
              </View>
              <Text style={styles.statusText}>
                Baro Sicil: <Text style={styles.bold}>{existing.bar_number}</Text>
              </Text>
              <Text style={styles.statusText}>
                Baro Şehir: <Text style={styles.bold}>{existing.bar_city}</Text>
              </Text>
              {existing.reviewer_note ? (
                <Text style={styles.statusText}>Not: {existing.reviewer_note}</Text>
              ) : null}
            </View>
          ) : (
            <View style={styles.form}>
              <Input
                label="Baro Sicil No"
                value={barNumber}
                onChangeText={setBarNumber}
                placeholder="örn: 12345"
                testID="ver-bar-number"
              />
              <Input
                label="Bağlı Olduğunuz Baro (Şehir)"
                value={barCity}
                onChangeText={setBarCity}
                placeholder="İstanbul"
                testID="ver-bar-city"
              />
              <Input
                label="Tam Ad Soyad"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Av. Adınız Soyadınız"
                testID="ver-full-name"
              />
              <Input
                label="Telefon"
                value={phone}
                onChangeText={setPhone}
                placeholder="+90 5xx xxx xx xx"
                keyboardType="phone-pad"
                testID="ver-phone"
              />
              <Input
                label="TC Kimlik No (opsiyonel)"
                value={idNumber}
                onChangeText={setIdNumber}
                placeholder="11 hane"
                keyboardType="number-pad"
                testID="ver-id"
              />
              <Input
                label="Notlar (opsiyonel)"
                value={notes}
                onChangeText={setNotes}
                placeholder="Eklemek istediğiniz bilgi"
                multiline
                numberOfLines={3}
                testID="ver-notes"
              />
              <Button
                label="Doğrulama Talebi Gönder"
                onPress={submit}
                loading={loading}
                fullWidth
                testID="ver-submit"
                style={{ marginTop: spacing.md }}
              />
              <Text style={styles.disclaimer}>
                Talebiniz admin ekibimizce incelenecektir. Bilgilerinizin doğruluğu
                Baro Sicil bilgi bankası üzerinden teyit edilir.
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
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
  form: { marginTop: spacing.lg },
  disclaimer: { ...typography.caption, color: colors.textTertiary, marginTop: spacing.md, lineHeight: 16 },
  statusBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 2,
    backgroundColor: colors.surface,
  },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: spacing.sm },
  statusTitle: { ...typography.h4 },
  statusText: { ...typography.body2, color: colors.textSecondary, marginTop: 4 },
  bold: { fontFamily: "Inter_600SemiBold", color: colors.textPrimary },
});

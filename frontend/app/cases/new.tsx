import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, Case } from "@/src/api";
import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { colors, spacing, typography } from "@/src/theme";

export default function NewCase() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [title, setTitle] = useState("");
  const [caseType, setCaseType] = useState("");
  const [description, setDescription] = useState("");
  const [court, setCourt] = useState("");
  const [caseNumber, setCaseNumber] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!title || !caseType) {
      Alert.alert("Eksik bilgi", "Başlık ve tür zorunlu.");
      return;
    }
    if (isDemo) {
      Alert.alert("Demo Modu", "Demoda dava kaydı yapılmaz. Hesap aç ve yeniden dene.");
      return;
    }
    setLoading(true);
    try {
      const r = await api<Case>("/cases", {
        method: "POST",
        body: {
          title,
          case_type: caseType,
          description,
          court,
          case_number: caseNumber,
        },
      });
      router.replace({ pathname: "/cases/[id]", params: { id: r.id } });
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
          <Pressable onPress={() => router.back()} style={styles.backBtn} testID="case-new-back">
            <Feather name="chevron-left" size={22} color={colors.textPrimary} />
          </Pressable>

          <Text style={styles.overline}>Yeni Dava</Text>
          <Text style={styles.title}>Yeni Dava Oluştur</Text>
          <Text style={styles.subtitle}>
            Dava bilgilerini girin. Detayları sonradan düzenleyebilirsiniz.
          </Text>

          <Input
            label="Dava Başlığı"
            value={title}
            onChangeText={setTitle}
            placeholder="örn: Yılmaz vs ABC AŞ"
            testID="case-title"
          />
          <Input
            label="Dava Türü"
            value={caseType}
            onChangeText={setCaseType}
            placeholder="örn: İş Hukuku"
            testID="case-type"
          />
          <Input
            label="Mahkeme (opsiyonel)"
            value={court}
            onChangeText={setCourt}
            placeholder="İstanbul 7. İş Mahkemesi"
            testID="case-court"
          />
          <Input
            label="Esas No (opsiyonel)"
            value={caseNumber}
            onChangeText={setCaseNumber}
            placeholder="2026/12345"
            testID="case-number"
          />
          <Input
            label="Açıklama"
            value={description}
            onChangeText={setDescription}
            placeholder="Dava özeti"
            multiline
            numberOfLines={5}
            testID="case-description"
          />

          <Button
            label="Davayı Oluştur"
            onPress={submit}
            loading={loading}
            fullWidth
            testID="case-submit"
            style={{ marginTop: spacing.md }}
          />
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
  subtitle: { ...typography.body1, color: colors.textSecondary, marginTop: spacing.sm, marginBottom: spacing.xl },
});

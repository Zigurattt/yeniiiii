import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { api, AIResponse } from "@/src/api";
import { Input } from "@/src/components/Input";
import { AIToolScreen } from "@/src/components/AIToolKit";
import { colors, radii, spacing, typography } from "@/src/theme";

type Persp = "balanced" | "favor_party_a" | "favor_party_b";

export default function ContractScreen() {
  const [text, setText] = useState("");
  const [perspective, setPerspective] = useState<Persp>("balanced");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (text.length < 80) {
      Alert.alert("Çok kısa", "Sözleşme metni en az 80 karakter olmalı.");
      return;
    }
    setLoading(true);
    setResult("");
    try {
      const r = await api<AIResponse>("/ai/contract-analysis", {
        method: "POST",
        body: { contract_text: text, perspective },
      });
      setResult(r.content);
    } catch (e: any) {
      Alert.alert("Hata", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AIToolScreen
      title="Sözleşme Analizi"
      subtitle="Sözleşme metnini yapıştır, AI riskleri ve önerileri çıkarsın."
      icon="file-text"
      submitLabel="Analiz Et"
      onSubmit={onSubmit}
      result={result}
      loading={loading}
    >
      <Text style={styles.label}>Analiz Perspektifi</Text>
      <View style={styles.row}>
        {([
          ["balanced", "Tarafsız"],
          ["favor_party_a", "Taraf A Lehine"],
          ["favor_party_b", "Taraf B Lehine"],
        ] as [Persp, string][]).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => setPerspective(k)}
            style={[styles.pill, perspective === k && styles.pillActive]}
            testID={`contract-persp-${k}`}
          >
            <Text style={[styles.pillText, perspective === k && styles.pillTextActive]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Input
        label="Sözleşme Metni"
        value={text}
        onChangeText={setText}
        placeholder="Sözleşme metnini buraya yapıştırın…"
        multiline
        numberOfLines={10}
        testID="contract-text-input"
      />
    </AIToolScreen>
  );
}

const styles = StyleSheet.create({
  label: { ...typography.body2Bold, color: colors.textPrimary, marginBottom: 6 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.md },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { ...typography.caption, color: colors.textSecondary },
  pillTextActive: { color: "#fff", fontFamily: "Inter_600SemiBold" },
});

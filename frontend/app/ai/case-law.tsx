import React, { useState } from "react";
import { Alert } from "react-native";
import { api, AIResponse } from "@/src/api";
import { Input } from "@/src/components/Input";
import { AIToolScreen } from "@/src/components/AIToolKit";

export default function CaseLawScreen() {
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!query.trim()) {
      Alert.alert("Eksik bilgi", "Sorgu zorunlu.");
      return;
    }
    setLoading(true);
    setResult("");
    try {
      const r = await api<AIResponse>("/ai/case-law", {
        method: "POST",
        body: { query, legal_area: area, max_results: 5 },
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
      title="Emsal Karar Arama"
      subtitle="Hukuki konuda Yargıtay/Danıştay emsal kararlarını bul."
      icon="search"
      submitLabel="Karar Ara"
      onSubmit={onSubmit}
      result={result}
      loading={loading}
    >
      <Input
        label="Hukuki Sorgu"
        value={query}
        onChangeText={setQuery}
        placeholder="örn: iş kazası tazminat manevi"
        testID="case-law-query"
      />
      <Input
        label="Hukuk Alanı (opsiyonel)"
        value={area}
        onChangeText={setArea}
        placeholder="örn: İş Hukuku, Ceza Hukuku"
        testID="case-law-area"
      />
    </AIToolScreen>
  );
}

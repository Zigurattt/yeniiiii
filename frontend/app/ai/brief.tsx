import React, { useState } from "react";
import { Alert } from "react-native";
import { api, AIResponse } from "@/src/api";
import { Input } from "@/src/components/Input";
import { AIToolScreen } from "@/src/components/AIToolKit";

export default function BriefScreen() {
  const [topic, setTopic] = useState("");
  const [detail, setDetail] = useState<"brief" | "medium" | "detailed">("medium");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!topic.trim()) {
      Alert.alert("Eksik bilgi", "Konu girin.");
      return;
    }
    setLoading(true);
    setResult("");
    try {
      const r = await api<AIResponse>("/ai/academic-brief", {
        method: "POST",
        body: { topic, detail_level: detail },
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
      title="Akademik Bilgi Notu"
      subtitle="Hukuki konuda akademik özet ve içtihat haritası."
      icon="book-open"
      submitLabel="Oluştur"
      onSubmit={onSubmit}
      result={result}
      loading={loading}
    >
      <Input
        label="Konu"
        value={topic}
        onChangeText={setTopic}
        placeholder="örn: TMK 174 mal rejimi tasfiyesi"
        testID="brief-topic"
      />
      <Input
        label="Detay Seviyesi (brief|medium|detailed)"
        value={detail}
        onChangeText={(v) => {
          const s = v.trim().toLowerCase();
          if (s === "brief" || s === "medium" || s === "detailed") setDetail(s as any);
          else setDetail("medium");
        }}
        placeholder="medium"
        testID="brief-detail"
      />
    </AIToolScreen>
  );
}

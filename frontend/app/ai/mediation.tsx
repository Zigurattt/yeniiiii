import React, { useState } from "react";
import { Alert } from "react-native";
import { api, AIResponse } from "@/src/api";
import { Input } from "@/src/components/Input";
import { AIToolScreen } from "@/src/components/AIToolKit";

const MED_SYSTEM =
  "Sen Türk Hukuku alanında arabuluculuk uzmanısın. Taraflar arasındaki uyuşmazlığı analiz et, " +
  "olası uzlaşma noktalarını bul ve adil bir arabuluculuk anlaşma taslağı öner. " +
  "Bu çıktı bir avukat tarafından doğrulanmalıdır.";

export default function MediationScreen() {
  const [partyA, setPartyA] = useState("");
  const [partyB, setPartyB] = useState("");
  const [dispute, setDispute] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!partyA || !partyB || dispute.length < 40) {
      Alert.alert("Eksik bilgi", "Tarafların adlarını ve uyuşmazlığın özetini (en az 40 karakter) girin.");
      return;
    }
    setLoading(true);
    setResult("");
    try {
      // We piggyback the petition endpoint with a mediation-specific prompt via chat
      const r = await api<AIResponse>("/ai/chat", {
        method: "POST",
        body: {
          session_id: `mediation-${Date.now()}`,
          message:
            `Aşağıdaki uyuşmazlık için arabuluculuk anlaşması taslağı hazırla.\n\n` +
            `Taraf A: ${partyA}\nTaraf B: ${partyB}\n\nUyuşmazlık özeti:\n${dispute}\n\n` +
            `Çıktı şu bölümleri içersin:\n1. Tarafların Pozisyonları\n2. Ortak Çıkar Noktaları\n` +
            `3. Olası Uzlaşma Senaryoları (3 alternatif)\n4. Önerilen Arabuluculuk Anlaşma Taslağı (madde madde)\n` +
            `5. Riskler ve Dikkat Edilecek Hususlar`,
          role_context: "lawyer",
        },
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
      title="Arabuluculuk"
      subtitle="Uyuşmazlık tarafları için AI destekli arabuluculuk anlaşma taslağı."
      icon="users"
      submitLabel="Anlaşma Taslağı Üret"
      onSubmit={onSubmit}
      result={result}
      loading={loading}
    >
      <Input
        label="Taraf A (Adı / Pozisyonu)"
        value={partyA}
        onChangeText={setPartyA}
        placeholder="örn: Ahmet Yılmaz (işveren)"
        testID="med-party-a"
      />
      <Input
        label="Taraf B (Adı / Pozisyonu)"
        value={partyB}
        onChangeText={setPartyB}
        placeholder="örn: Ayşe Demir (işçi)"
        testID="med-party-b"
      />
      <Input
        label="Uyuşmazlığın Özeti"
        value={dispute}
        onChangeText={setDispute}
        placeholder="Uyuşmazlığı, tarafların pozisyonlarını ve talepleri ayrıntılı yazın."
        multiline
        numberOfLines={6}
        testID="med-dispute"
      />
    </AIToolScreen>
  );
}

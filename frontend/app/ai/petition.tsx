import React, { useState } from "react";
import { Alert } from "react-native";
import { api, AIResponse } from "@/src/api";
import { Input } from "@/src/components/Input";
import { AIToolScreen } from "@/src/components/AIToolKit";

export default function PetitionScreen() {
  const [template, setTemplate] = useState("");
  const [facts, setFacts] = useState("");
  const [petitioner, setPetitioner] = useState("");
  const [respondent, setRespondent] = useState("");
  const [court, setCourt] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!template.trim() || !facts.trim()) {
      Alert.alert("Eksik bilgi", "Dilekçe türü ve olaylar zorunlu.");
      return;
    }
    setLoading(true);
    setResult("");
    try {
      const r = await api<AIResponse>("/ai/petition", {
        method: "POST",
        body: {
          template,
          facts,
          petitioner_name: petitioner,
          respondent_name: respondent,
          court,
        },
      });
      setResult(r.content);
    } catch (e: any) {
      Alert.alert("Hata", e.message || "AI hizmeti çalışmadı");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AIToolScreen
      title="Dilekçe Oluştur"
      subtitle="Olayların özetini gir, dilekçe taslağını üretelim."
      icon="edit-3"
      submitLabel="Dilekçeyi Oluştur"
      onSubmit={onSubmit}
      result={result}
      loading={loading}
    >
      <Input
        label="Dilekçe Türü"
        value={template}
        onChangeText={setTemplate}
        placeholder="örn: boşanma, işten çıkarma, tüketici şikayeti"
        testID="petition-template-input"
      />
      <Input
        label="Mahkeme (opsiyonel)"
        value={court}
        onChangeText={setCourt}
        placeholder="örn: İstanbul 2. Aile Mahkemesi"
        testID="petition-court-input"
      />
      <Input
        label="Davacı / Müşteki"
        value={petitioner}
        onChangeText={setPetitioner}
        placeholder="Ad Soyad"
        testID="petition-petitioner-input"
      />
      <Input
        label="Davalı / Şüpheli"
        value={respondent}
        onChangeText={setRespondent}
        placeholder="Ad Soyad"
        testID="petition-respondent-input"
      />
      <Input
        label="Olayların Özeti"
        value={facts}
        onChangeText={setFacts}
        placeholder="Davanın konusunu birkaç paragrafta özetleyin"
        multiline
        numberOfLines={6}
        testID="petition-facts-input"
      />
    </AIToolScreen>
  );
}

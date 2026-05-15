import React, { useState } from "react";
import { Alert } from "react-native";
import { api, AIResponse } from "@/src/api";
import { Input } from "@/src/components/Input";
import { AIToolScreen } from "@/src/components/AIToolKit";

export default function TranscriptScreen() {
  const [text, setText] = useState("");
  const [audioSummary, setAudioSummary] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (text.length < 60) {
      Alert.alert("Çok kısa", "Transkript metni en az 60 karakter olmalı.");
      return;
    }
    setLoading(true);
    setResult("");
    try {
      const r = await api<AIResponse>("/ai/transcript-verify", {
        method: "POST",
        body: { transcript_text: text, audio_summary: audioSummary || undefined },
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
      title="Transkript Doğrula"
      subtitle="Duruşma / görüşme transkriptini AI ile analiz et."
      icon="check-square"
      submitLabel="Doğrula"
      onSubmit={onSubmit}
      result={result}
      loading={loading}
    >
      <Input
        label="Transkript"
        value={text}
        onChangeText={setText}
        placeholder="Duruşma transkriptini buraya yapıştırın…"
        multiline
        numberOfLines={10}
        testID="transcript-text"
      />
      <Input
        label="Ses Kaydı Özeti (opsiyonel)"
        value={audioSummary}
        onChangeText={setAudioSummary}
        placeholder="Ses kaydından ne duyduğunuzun kısa özeti"
        multiline
        numberOfLines={3}
        testID="transcript-audio"
      />
    </AIToolScreen>
  );
}

import { Feather } from "@expo/vector-icons";
import { Audio } from "expo-av";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, AIResponse } from "@/src/api";
import { Button } from "@/src/components/Button";
import { AIResultBlock } from "@/src/components/AIToolKit";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Status = "idle" | "recording" | "stopping" | "ready" | "analyzing" | "done";

export default function HearingListenerScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const [duration, setDuration] = useState(0);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [audioNote, setAudioNote] = useState("");
  const [result, setResult] = useState("");
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<number | null>(null);
  const pulse = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  useEffect(() => {
    if (status === "recording") {
      pulse.value = withRepeat(withTiming(1.15, { duration: 700 }), -1, true);
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(1, { duration: 200 });
    }
    return () => cancelAnimation(pulse);
  }, [status, pulse]);

  useEffect(() => {
    if (status === "recording") {
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000) as any;
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status]);

  const start = async () => {
    try {
      const { status: perm, canAskAgain } = await Audio.requestPermissionsAsync();
      if (perm !== "granted") {
        Alert.alert(
          "Mikrofon İzni Gerekli",
          "Duruşma kaydı için mikrofon erişimine ihtiyacımız var.",
          [
            { text: "İptal", style: "cancel" },
            !canAskAgain
              ? { text: "Ayarlara Git", onPress: () => Linking.openSettings() }
              : { text: "Tamam" },
          ],
        );
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });
      const r = new Audio.Recording();
      await r.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await r.startAsync();
      recordingRef.current = r;
      setDuration(0);
      setRecordingUri(null);
      setStatus("recording");
    } catch (e: any) {
      Alert.alert("Hata", e.message);
    }
  };

  const stop = async () => {
    if (!recordingRef.current) return;
    setStatus("stopping");
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      setRecordingUri(uri ?? null);
      recordingRef.current = null;
      setStatus("ready");
    } catch (e: any) {
      Alert.alert("Hata", e.message);
      setStatus("idle");
    }
  };

  const analyze = async () => {
    setStatus("analyzing");
    setResult("");
    try {
      // Note: Local audio transcription would require a STT API. We currently
      // analyze a manual summary the user types. Once we ship Whisper STT, this
      // will switch to uploading the audio for transcript generation.
      const r = await api<AIResponse>("/ai/transcript-verify", {
        method: "POST",
        body: {
          transcript_text: audioNote.trim() || "Duruşma kayıt özeti girilmedi.",
          audio_summary: `Toplam kayıt süresi: ${duration}s.`,
        },
      });
      setResult(r.content);
      setStatus("done");
    } catch (e: any) {
      Alert.alert("Hata", e.message);
      setStatus("ready");
    }
  };

  const reset = () => {
    setStatus("idle");
    setDuration(0);
    setRecordingUri(null);
    setResult("");
    setAudioNote("");
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="hl-back">
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Duruşma Dinleyici</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Text style={styles.overline}>BETA</Text>
        <Text style={styles.heading}>Duruşmayı Kaydet & Analiz Et</Text>
        <Text style={styles.subtitle}>
          Mikrofonu açın, duruşma sırasında kaydedin. Bitince AI ile transkripti
          doğrulayıp tutarsızlıkları işaretleyelim.
        </Text>

        <View style={styles.micWrap}>
          <Animated.View style={[styles.micGlow, aStyle]} />
          <Pressable
            onPress={status === "recording" ? stop : start}
            disabled={status === "stopping" || status === "analyzing"}
            style={[
              styles.micBtn,
              status === "recording" && { backgroundColor: colors.error },
            ]}
            testID="hl-mic-btn"
          >
            {status === "stopping" ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Feather
                name={status === "recording" ? "square" : "mic"}
                size={32}
                color="#fff"
              />
            )}
          </Pressable>
        </View>
        <Text style={styles.timer}>{fmt(duration)}</Text>
        <Text style={styles.status}>
          {status === "idle" && "Kayıt için mikrofona dokunun"}
          {status === "recording" && "Kayıt yapılıyor… Bitirmek için tekrar dokunun"}
          {status === "stopping" && "Kayıt sonlandırılıyor…"}
          {status === "ready" && "Kayıt hazır. AI analizi için aşağıdan devam edin."}
          {status === "analyzing" && "AI analiz ediyor…"}
          {status === "done" && "Analiz tamamlandı."}
        </Text>

        {(status === "ready" || status === "analyzing" || status === "done") && (
          <View style={{ marginTop: spacing.lg }}>
            <Text style={styles.noteLabel}>Duruşma Özeti (transkript yerine geçecek metin)</Text>
            <Text style={styles.noteHint}>
              Ses dosyası yerel kaydedildi. Tam STT entegrasyonu eklenene kadar duruşmanın özetini elle girin.
            </Text>
            <View style={styles.noteBox}>
              <Text style={styles.noteText} numberOfLines={4}>
                {audioNote || "(henüz özet girilmedi - aşağıdaki Transkript Doğrula aracını kullanarak metin girebilirsiniz)"}
              </Text>
            </View>
            <Button
              label="Transkript Doğrula Sayfasına Git"
              variant="secondary"
              onPress={() => router.push("/ai/transcript")}
              fullWidth
              testID="hl-transcript-btn"
              style={{ marginTop: spacing.md }}
            />
            <Button
              label={status === "analyzing" ? "Analiz Ediliyor..." : "Şu Anki Notla AI Analizi"}
              onPress={analyze}
              loading={status === "analyzing"}
              fullWidth
              testID="hl-analyze-btn"
              style={{ marginTop: 8 }}
            />
            <Button
              label="Sıfırla"
              variant="ghost"
              onPress={reset}
              fullWidth
              testID="hl-reset-btn"
              style={{ marginTop: 8 }}
            />
          </View>
        )}

        <AIResultBlock content={result} loading={status === "analyzing" && !result} />

        {recordingUri && (
          <Text style={styles.uri} numberOfLines={1}>
            Dosya: {recordingUri.split("/").slice(-1)[0]}
          </Text>
        )}

        <View style={styles.tipBox}>
          <Feather name="info" size={14} color={colors.primary} />
          <Text style={styles.tipText}>
            Tam ses-metin (STT) entegrasyonu için Whisper veya benzeri bir servis önümüzdeki sürümde eklenecek.
            Şimdilik kayıt yereldedir, analiz için özet metni siz girersiniz.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...typography.h3, color: colors.textPrimary },
  overline: { ...typography.overline, color: colors.primary },
  heading: { ...typography.h1, color: colors.textPrimary, marginTop: 6 },
  subtitle: { ...typography.body2, color: colors.textSecondary, marginTop: 8 },
  micWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xl,
    width: 200,
    height: 200,
    alignSelf: "center",
  },
  micGlow: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(122,31,43,0.15)",
  },
  micBtn: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.lg,
  },
  timer: {
    ...typography.h1,
    color: colors.textPrimary,
    textAlign: "center",
    marginTop: spacing.md,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
  },
  status: { ...typography.body2, color: colors.textSecondary, textAlign: "center", marginTop: 6 },
  noteLabel: { ...typography.body2Bold, color: colors.textPrimary },
  noteHint: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  noteBox: {
    marginTop: 8,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 80,
  },
  noteText: { ...typography.body2, color: colors.textPrimary, lineHeight: 20 },
  uri: { ...typography.caption, color: colors.textTertiary, marginTop: spacing.md, textAlign: "center" },
  tipBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "rgba(122,31,43,0.05)",
    padding: spacing.md,
    borderRadius: radii.lg,
    marginTop: spacing.lg,
  },
  tipText: { ...typography.caption, color: colors.textSecondary, flex: 1, lineHeight: 16 },
});

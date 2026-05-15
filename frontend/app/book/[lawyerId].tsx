import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, Lawyer } from "@/src/api";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

const TIMES = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

function next7Days(): Date[] {
  const arr: Date[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 1; i <= 7; i++) {
    arr.push(new Date(today.getTime() + i * 86400000));
  }
  return arr;
}

const MONTH_TR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const DAY_TR = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

export default function Book() {
  const router = useRouter();
  const { lawyerId } = useLocalSearchParams<{ lawyerId: string }>();
  const [lawyer, setLawyer] = useState<Lawyer | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const days = useMemo(() => next7Days(), []);
  const [selectedDay, setSelectedDay] = useState<Date>(days[0]);
  const [selectedTime, setSelectedTime] = useState<string>("10:00");
  const [type, setType] = useState<"online" | "office">("online");
  const [notes, setNotes] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!lawyerId) return;
    (async () => {
      try {
        const l = await api<Lawyer>(`/lawyers/${lawyerId}`);
        setLawyer(l);
      } catch (e) {
        console.warn(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [lawyerId]);

  const onConfirm = async () => {
    if (!lawyer) return;
    setSubmitting(true);
    setError(null);
    try {
      const dt = new Date(selectedDay);
      const [h, m] = selectedTime.split(":").map(Number);
      dt.setHours(h, m, 0, 0);
      await api("/appointments", {
        method: "POST",
        body: {
          lawyer_id: lawyer.id,
          scheduled_at: dt.toISOString(),
          consultation_type: type,
          notes: notes || undefined,
        },
      });
      setSuccess(true);
    } catch (e: any) {
      setError(e.message || "Randevu oluşturulamadı");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (!lawyer) {
    return (
      <View style={styles.center}>
        <Text style={typography.body1}>Avukat bulunamadı</Text>
      </View>
    );
  }

  if (success) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.successWrap}>
          <Animated.View entering={FadeInDown.springify()} style={styles.successIcon}>
            <Feather name="check" size={40} color="#fff" />
          </Animated.View>
          <Text style={styles.successTitle}>Randevu Talebin Alındı</Text>
          <Text style={styles.successSub}>
            {lawyer.full_name} talebini inceleyip onayladığında haberin olacak.
          </Text>
          <Button
            label="Randevularıma Git"
            onPress={() => router.replace("/(tabs)/appointments")}
            style={{ marginTop: spacing.xl }}
            fullWidth
            testID="book-success-go"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Randevu Al</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        <View style={styles.lawyerCard}>
          <Image source={{ uri: lawyer.avatar_url }} style={styles.avatar} />
          <View style={{ flex: 1 }}>
            <Text style={styles.lawyerName}>{lawyer.full_name}</Text>
            <Text style={styles.lawyerSpec}>{lawyer.specializations[0]}</Text>
            <View style={styles.feeBadge}>
              <Text style={styles.feeBadgeText}>
                ₺ {lawyer.hourly_rate.toLocaleString("tr-TR")} / saat
              </Text>
            </View>
          </View>
        </View>

        {step === 1 ? (
          <>
            <Section title="Görüşme Türü">
              <View style={{ flexDirection: "row", gap: 10 }}>
                <TypeCard
                  active={type === "online"}
                  onPress={() => setType("online")}
                  icon="video"
                  label="Online"
                  sub="Görüntülü görüşme"
                  testID="book-type-online"
                />
                <TypeCard
                  active={type === "office"}
                  onPress={() => setType("office")}
                  icon="map-pin"
                  label="Ofiste"
                  sub="Yüz yüze"
                  testID="book-type-office"
                />
              </View>
            </Section>

            <Section title="Tarih Seç">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10 }}
              >
                {days.map((d) => {
                  const active = d.getTime() === selectedDay.getTime();
                  return (
                    <Pressable
                      key={d.toISOString()}
                      onPress={() => setSelectedDay(d)}
                      style={[styles.dayCard, active && styles.dayCardActive]}
                      testID={`book-day-${d.getDate()}`}
                    >
                      <Text style={[styles.dayWeek, active && styles.dayActiveText]}>
                        {DAY_TR[d.getDay()]}
                      </Text>
                      <Text style={[styles.dayNum, active && styles.dayActiveText]}>
                        {d.getDate()}
                      </Text>
                      <Text style={[styles.dayMonth, active && styles.dayActiveText]}>
                        {MONTH_TR[d.getMonth()]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </Section>

            <Section title="Saat Seç">
              <View style={styles.timeGrid}>
                {TIMES.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setSelectedTime(t)}
                    style={[styles.timeChip, selectedTime === t && styles.timeChipActive]}
                    testID={`book-time-${t}`}
                  >
                    <Text
                      style={[
                        styles.timeText,
                        selectedTime === t && styles.timeTextActive,
                      ]}
                    >
                      {t}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Section>

            <Section title="Notlar (opsiyonel)">
              <Input
                value={notes}
                onChangeText={setNotes}
                placeholder="Görüşme öncesi avukatın bilmesini istediklerini yaz…"
                multiline
                numberOfLines={4}
                style={{ minHeight: 100, textAlignVertical: "top" }}
                testID="book-notes-input"
              />
            </Section>
          </>
        ) : (
          <Animated.View entering={FadeInDown}>
            <Section title="Özet">
              <SummaryRow label="Görüşme" value={type === "online" ? "Online" : "Ofiste"} />
              <SummaryRow
                label="Tarih"
                value={selectedDay.toLocaleDateString("tr-TR", {
                  weekday: "long",
                  day: "2-digit",
                  month: "long",
                })}
              />
              <SummaryRow label="Saat" value={selectedTime} />
              <SummaryRow label="Süre" value="1 saat" />
              <SummaryRow
                label="Ücret"
                value={`₺ ${lawyer.hourly_rate.toLocaleString("tr-TR")}`}
                accent
              />
            </Section>

            <View style={styles.infoBox}>
              <Feather name="info" size={16} color={colors.primary} />
              <Text style={styles.infoText}>
                Bu MVP versiyonunda ödeme MOCK olarak alınmaktadır. Avukat talebini onayladığında
                gerçek ödeme akışı devreye girecektir.
              </Text>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </Animated.View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step === 1 ? (
          <Button
            label="Devam Et"
            fullWidth
            onPress={() => setStep(2)}
            testID="book-continue-btn"
          />
        ) : (
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button
              label="Geri"
              variant="secondary"
              onPress={() => setStep(1)}
              style={{ flex: 1 }}
            />
            <Button
              label="Onayla & Talep Gönder"
              onPress={onConfirm}
              loading={submitting}
              style={{ flex: 2 }}
              testID="book-confirm-btn"
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={{ marginTop: spacing.lg }}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
);

const TypeCard: React.FC<{
  active: boolean;
  onPress: () => void;
  icon: keyof typeof Feather.glyphMap;
  label: string;
  sub: string;
  testID: string;
}> = ({ active, onPress, icon, label, sub, testID }) => (
  <Pressable
    onPress={onPress}
    style={[styles.typeCard, active && styles.typeCardActive]}
    testID={testID}
  >
    <Feather name={icon} size={20} color={active ? "#fff" : colors.primary} />
    <Text style={[styles.typeLabel, active && { color: "#fff" }]}>{label}</Text>
    <Text style={[styles.typeSub, active && { color: "rgba(255,255,255,0.85)" }]}>{sub}</Text>
  </Pressable>
);

const SummaryRow: React.FC<{ label: string; value: string; accent?: boolean }> = ({
  label,
  value,
  accent,
}) => (
  <View style={styles.summaryRow}>
    <Text style={styles.summaryLabel}>{label}</Text>
    <Text style={[styles.summaryValue, accent && { color: colors.primary, fontSize: 20 }]}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { ...typography.h4, color: colors.textPrimary, flex: 1, textAlign: "center" },
  lawyerCard: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#fff" },
  lawyerName: { ...typography.h4, color: colors.textPrimary },
  lawyerSpec: { ...typography.body2, color: colors.textSecondary, marginTop: 2 },
  feeBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(122,31,43,0.08)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    marginTop: 6,
  },
  feeBadgeText: { ...typography.caption, color: colors.primary, fontFamily: "Inter_600SemiBold" },
  sectionTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.sm },
  typeCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 6,
  },
  typeCardActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeLabel: { ...typography.h4, color: colors.textPrimary, marginTop: 4 },
  typeSub: { ...typography.caption, color: colors.textSecondary },
  dayCard: {
    width: 64,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  dayCardActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayWeek: { ...typography.caption, color: colors.textSecondary },
  dayNum: { ...typography.h3, color: colors.textPrimary, marginVertical: 2 },
  dayMonth: { ...typography.caption, color: colors.textTertiary },
  dayActiveText: { color: "#fff" },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  timeChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timeChipActive: { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary },
  timeText: { ...typography.body2Bold, color: colors.textPrimary },
  timeTextActive: { color: "#fff" },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  summaryLabel: { ...typography.body2, color: colors.textSecondary },
  summaryValue: { ...typography.body2Bold, color: colors.textPrimary },
  infoBox: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "rgba(122,31,43,0.06)",
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  infoText: { ...typography.caption, color: colors.textSecondary, flex: 1, lineHeight: 18 },
  errorText: { color: colors.error, ...typography.body2, marginTop: spacing.md },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    paddingBottom: spacing.lg + 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadows.lg,
  },
  successWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: { ...typography.h2, color: colors.textPrimary, marginTop: spacing.lg, textAlign: "center" },
  successSub: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.sm,
    maxWidth: 320,
  },
});

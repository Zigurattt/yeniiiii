import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Slot = { day_of_week: number; start_time: string; end_time: string; enabled: boolean };
const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

const DEFAULT_SLOTS: Slot[] = DAYS.map((_, i) => ({
  day_of_week: i,
  start_time: i <= 4 ? "09:00" : "00:00",
  end_time: i <= 4 ? "17:00" : "00:00",
  enabled: i <= 4,
}));

export default function Availability() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [slots, setSlots] = useState<Slot[]>(DEFAULT_SLOTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemo) {
        setSlots(DEFAULT_SLOTS);
      } else {
        const r = await api<{ slots: Slot[]; timezone: string }>("/lawyer/availability");
        if (r.slots && r.slots.length > 0) {
          // Reconstruct full 7-day list
          const map = new Map(r.slots.map((s) => [s.day_of_week, s]));
          setSlots(
            DAYS.map((_, i) =>
              map.get(i) ?? { day_of_week: i, start_time: "09:00", end_time: "17:00", enabled: false },
            ),
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const updateSlot = (idx: number, patch: Partial<Slot>) =>
    setSlots((arr) => arr.map((s, i) => (i === idx ? { ...s, ...patch } : s)));

  const save = async () => {
    if (isDemo) {
      Alert.alert("Demo Modu", "Demoda kalıcı kayıt yapılamıyor.");
      return;
    }
    setSaving(true);
    try {
      await api("/lawyer/availability", {
        method: "PUT",
        body: { slots, timezone: "Europe/Istanbul" },
      });
      Alert.alert("Kaydedildi", "Müsaitlik güncellendi.");
    } catch (e: any) {
      Alert.alert("Hata", e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Müsaitlik</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Text style={styles.overline}>HAFTALIK ÇALIŞMA SAATLERİM</Text>
        <Text style={styles.subtitle}>
          Görüşme ve randevu için müsait olduğunuz saatleri belirleyin. Müvekkilleriniz sadece bu saatlerde randevu alabilir.
        </Text>

        <View style={{ marginTop: spacing.lg, gap: 8 }}>
          {slots.map((s, idx) => (
            <View key={idx} style={styles.slotCard}>
              <View style={{ width: 60 }}>
                <Text style={styles.dayName}>{DAYS[idx]}</Text>
              </View>
              <View style={styles.timeRow}>
                <TextInput
                  value={s.start_time}
                  onChangeText={(v) => updateSlot(idx, { start_time: v })}
                  editable={s.enabled}
                  style={[styles.timeInput, !s.enabled && { opacity: 0.4 }]}
                  placeholder="09:00"
                  placeholderTextColor={colors.textTertiary}
                  testID={`slot-start-${idx}`}
                />
                <Text style={styles.dash}>—</Text>
                <TextInput
                  value={s.end_time}
                  onChangeText={(v) => updateSlot(idx, { end_time: v })}
                  editable={s.enabled}
                  style={[styles.timeInput, !s.enabled && { opacity: 0.4 }]}
                  placeholder="17:00"
                  placeholderTextColor={colors.textTertiary}
                  testID={`slot-end-${idx}`}
                />
              </View>
              <Switch
                value={s.enabled}
                onValueChange={(v) => updateSlot(idx, { enabled: v })}
                trackColor={{ false: "#E5E5E5", true: colors.primary }}
                thumbColor="#fff"
                testID={`slot-toggle-${idx}`}
              />
            </View>
          ))}
        </View>

        <Button
          label="Kaydet"
          onPress={save}
          loading={saving}
          fullWidth
          style={{ marginTop: spacing.xl }}
          testID="availability-save-btn"
        />

        <View style={styles.tipBox}>
          <Feather name="info" size={14} color={colors.primary} />
          <Text style={styles.tipText}>
            Saat formatı HH:MM (24 saat). Müvekkillerin gördüğü randevu slotları ücretli hizmetinizin süresine göre üretilir.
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
  subtitle: { ...typography.body2, color: colors.textSecondary, marginTop: 6 },
  slotCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.sm,
  },
  dayName: { ...typography.body1, color: colors.textPrimary, fontFamily: "Inter_600SemiBold" },
  timeRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  timeInput: {
    flex: 1,
    height: 38,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    textAlign: "center",
    ...typography.body2Bold,
  },
  dash: { color: colors.textTertiary, fontSize: 14 },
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

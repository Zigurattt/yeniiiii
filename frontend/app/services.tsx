import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Service = {
  id: string;
  name: string;
  description?: string | null;
  category: string;
  duration_minutes: number;
  price: number;
  consultation_type: "online" | "office";
  active: boolean;
};

const EMPTY: Partial<Service> = {
  name: "",
  description: "",
  category: "Genel",
  duration_minutes: 30,
  price: 1500,
  consultation_type: "online",
  active: true,
};

export default function ServicesCatalog() {
  const router = useRouter();
  const { isDemo } = useAuth();
  const [items, setItems] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; editing?: Service | null }>({ open: false });
  const [form, setForm] = useState<Partial<Service>>(EMPTY);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemo) {
        setItems([
          { id: "s1", name: "İlk Hukuki Danışmanlık", category: "Genel", duration_minutes: 30, price: 1500, consultation_type: "online", active: true, description: "30 dakikalık ön değerlendirme görüşmesi." },
          { id: "s2", name: "Dava Vekaleti", category: "Aile Hukuku", duration_minutes: 60, price: 12500, consultation_type: "office", active: true, description: "Dava sürecinin tamamı için vekalet." },
        ]);
      } else {
        const r = await api<Service[]>("/lawyer/services");
        setItems(r);
      }
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openCreate = () => {
    setForm(EMPTY);
    setModal({ open: true, editing: null });
  };
  const openEdit = (s: Service) => {
    setForm(s);
    setModal({ open: true, editing: s });
  };
  const close = () => setModal({ open: false });

  const save = async () => {
    if (!form.name || !form.price) {
      Alert.alert("Eksik", "Hizmet adı ve ücret zorunlu");
      return;
    }
    if (isDemo) {
      Alert.alert("Demo Modu", "Demoda kalıcı kayıt yapılamıyor.");
      return;
    }
    try {
      const body = {
        name: form.name,
        description: form.description ?? "",
        category: form.category ?? "Genel",
        duration_minutes: Number(form.duration_minutes) || 30,
        price: Number(form.price) || 0,
        consultation_type: form.consultation_type ?? "online",
        active: form.active ?? true,
      };
      if (modal.editing) {
        await api(`/lawyer/services/${modal.editing.id}`, { method: "PATCH", body });
      } else {
        await api("/lawyer/services", { method: "POST", body });
      }
      close();
      await load();
    } catch (e: any) {
      Alert.alert("Hata", e.message);
    }
  };

  const remove = async (s: Service) => {
    Alert.alert("Sil", `"${s.name}" hizmeti silinsin mi?`, [
      { text: "İptal", style: "cancel" },
      {
        text: "Sil",
        style: "destructive",
        onPress: async () => {
          if (isDemo) return;
          try {
            await api(`/lawyer/services/${s.id}`, { method: "DELETE" });
            await load();
          } catch (e: any) {
            Alert.alert("Hata", e.message);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Hizmet Kataloğum</Text>
        <Pressable onPress={openCreate} style={styles.addBtn} testID="service-add-btn">
          <Feather name="plus" size={20} color="#fff" />
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="package" size={42} color={colors.textTertiary} />
          <Text style={styles.emptyText}>Henüz hizmet eklemedin</Text>
          <Pressable onPress={openCreate} style={styles.cta} testID="service-empty-add">
            <Feather name="plus" size={16} color="#fff" />
            <Text style={styles.ctaText}>İlk Hizmetimi Ekle</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={styles.cardName}>{item.name}</Text>
                  {!item.active && (
                    <View style={styles.inactiveBadge}>
                      <Text style={styles.inactiveText}>Pasif</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.cardMeta}>
                  {item.category} • {item.duration_minutes} dk • {item.consultation_type === "online" ? "Online" : "Ofiste"}
                </Text>
                {item.description ? (
                  <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                ) : null}
                <Text style={styles.cardPrice}>₺{item.price.toLocaleString("tr-TR")}</Text>
              </View>
              <View style={{ gap: 6 }}>
                <Pressable onPress={() => openEdit(item)} style={styles.iconBtn} testID={`service-edit-${item.id}`}>
                  <Feather name="edit-2" size={14} color={colors.textPrimary} />
                </Pressable>
                <Pressable onPress={() => remove(item)} style={[styles.iconBtn, { backgroundColor: "#FEEBED" }]} testID={`service-del-${item.id}`}>
                  <Feather name="trash-2" size={14} color={colors.error} />
                </Pressable>
              </View>
            </View>
          )}
        />
      )}

      <Modal animationType="slide" presentationStyle="pageSheet" visible={modal.open} onRequestClose={close}>
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Pressable onPress={close}>
              <Text style={{ color: colors.textSecondary }}>İptal</Text>
            </Pressable>
            <Text style={styles.modalTitle}>
              {modal.editing ? "Hizmeti Düzenle" : "Yeni Hizmet"}
            </Text>
            <Pressable onPress={save} testID="service-save">
              <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>Kaydet</Text>
            </Pressable>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg }}>
            <Input
              label="Hizmet Adı"
              value={form.name ?? ""}
              onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
              placeholder="örn: İlk Görüşme"
              testID="service-name"
            />
            <Input
              label="Açıklama"
              value={form.description ?? ""}
              onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
              placeholder="Hizmet hakkında kısa açıklama"
              multiline
              numberOfLines={3}
            />
            <Input
              label="Kategori"
              value={form.category ?? ""}
              onChangeText={(v) => setForm((f) => ({ ...f, category: v }))}
              placeholder="Genel, Aile Hukuku, …"
            />
            <Input
              label="Süre (dakika)"
              value={String(form.duration_minutes ?? "")}
              onChangeText={(v) => setForm((f) => ({ ...f, duration_minutes: Number(v) }))}
              keyboardType="number-pad"
            />
            <Input
              label="Ücret (TL)"
              value={String(form.price ?? "")}
              onChangeText={(v) => setForm((f) => ({ ...f, price: Number(v) }))}
              keyboardType="number-pad"
              testID="service-price"
            />
            <Text style={{ ...typography.body2Bold, marginTop: spacing.sm }}>Görüşme Tipi</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
              {(["online", "office"] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setForm((f) => ({ ...f, consultation_type: m }))}
                  style={[styles.pill, form.consultation_type === m && styles.pillActive]}
                >
                  <Text style={[styles.pillText, form.consultation_type === m && { color: "#fff" }]}>
                    {m === "online" ? "Online" : "Ofiste"}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: spacing.md }}>
              <Text style={{ flex: 1, ...typography.body1 }}>Aktif</Text>
              <Switch
                value={form.active ?? true}
                onValueChange={(v) => setForm((f) => ({ ...f, active: v }))}
                trackColor={{ false: "#E5E5E5", true: colors.primary }}
                thumbColor="#fff"
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  title: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { alignItems: "center", padding: spacing.xxl, gap: spacing.sm },
  emptyText: { ...typography.h4, color: colors.textPrimary, marginTop: spacing.md },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radii.lg,
    marginTop: spacing.lg,
  },
  ctaText: { color: "#fff", ...typography.button },
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.sm,
  },
  cardName: { ...typography.body1, color: colors.textPrimary, fontFamily: "Inter_600SemiBold" },
  cardMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  cardDesc: { ...typography.body2, color: colors.textSecondary, marginTop: 4, lineHeight: 18 },
  cardPrice: { ...typography.h4, color: colors.primary, marginTop: spacing.sm },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  inactiveBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  inactiveText: { ...typography.caption, color: colors.textTertiary, fontSize: 10 },
  modalSafe: { flex: 1, backgroundColor: "#fff" },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: { ...typography.h4, color: colors.textPrimary },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { ...typography.body2, color: colors.textSecondary },
});

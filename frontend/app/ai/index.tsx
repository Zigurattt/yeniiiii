import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

type Tool = {
  id: string;
  title: string;
  desc: string;
  icon: keyof typeof Feather.glyphMap;
  href: string;
  premium?: boolean;
};

const TOOLS: Tool[] = [
  {
    id: "petition",
    title: "Dilekçe & Sözleşme",
    desc: "AI ile hızlıca hukuki dilekçe ve sözleşme oluştur.",
    icon: "edit-3",
    href: "/ai/petition",
  },
  {
    id: "case-law",
    title: "Emsal Karar Arama",
    desc: "Yargıtay ve Danıştay kararlarını AI ile anla.",
    icon: "search",
    href: "/ai/case-law",
  },
  {
    id: "contract",
    title: "Sözleşme Analizi",
    desc: "Sözleşme metnini analiz et, riskleri tespit et.",
    icon: "file-text",
    href: "/ai/contract",
  },
  {
    id: "transcript",
    title: "Transkript Doğrula",
    desc: "Duruşma transkriptlerini AI ile kontrol et.",
    icon: "check-square",
    href: "/ai/transcript",
  },
  {
    id: "hearing-listener",
    title: "Duruşma Dinleyici",
    desc: "Duruşmayı kaydet, AI ile analiz et.",
    icon: "mic",
    href: "/ai/hearing-listener",
  },
  {
    id: "brief",
    title: "Akademik Bilgi Notu",
    desc: "Hukuki konularda akademik özet üret.",
    icon: "book-open",
    href: "/ai/brief",
  },
  {
    id: "mediation",
    title: "Arabuluculuk",
    desc: "Uyuşmazlıklara AI destekli anlaşma taslağı.",
    icon: "users",
    href: "/ai/mediation",
  },
  {
    id: "chat",
    title: "Hukuki Asistan",
    desc: "AI hukuki danışmanla sohbet et.",
    icon: "message-square",
    href: "/ai/chat",
  },
  {
    id: "templates",
    title: "Dilekçe Şablonları",
    desc: "39.000+ hazır şablonu keşfet (41 alan).",
    icon: "layers",
    href: "/ai/templates",
  },
];

export default function AIIndex() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} testID="ai-tools-back">
          <Feather name="chevron-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.overline}>Hukuki Araçlar</Text>
        <Text style={styles.title}>AI Destekli Araçlar</Text>
        <Text style={styles.subtitle}>
          Hukuk pratiğini AI ile hızlandır. Claude Sonnet 4.5 destekli profesyonel araçlar.
        </Text>

        <View style={styles.grid}>
          {TOOLS.map((t, idx) => (
            <Animated.View
              key={t.id}
              entering={FadeInDown.delay(80 * idx)}
              style={styles.cardWrap}
            >
              <Pressable
                onPress={() => router.push(t.href as any)}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
                testID={`ai-tool-${t.id}`}
              >
                <View style={styles.iconBubble}>
                  <Feather name={t.icon} size={20} color={colors.primary} />
                </View>
                <Text style={styles.cardTitle}>{t.title}</Text>
                <Text style={styles.cardDesc}>{t.desc}</Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  overline: { ...typography.overline, color: colors.primary },
  title: { ...typography.h1, color: colors.textPrimary, marginTop: 6 },
  subtitle: { ...typography.body1, color: colors.textSecondary, marginTop: spacing.sm },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  cardWrap: { width: "47%" },
  card: {
    borderRadius: radii.lg,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    minHeight: 160,
    ...shadows.sm,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  cardTitle: { ...typography.h4, color: colors.textPrimary, fontSize: 16 },
  cardDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 4, lineHeight: 16 },
});

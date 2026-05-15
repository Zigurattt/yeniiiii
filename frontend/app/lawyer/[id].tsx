import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, Lawyer } from "@/src/api";
import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

const HEADER_HEIGHT = 320;
const { width } = Dimensions.get("window");

export default function LawyerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [lawyer, setLawyer] = useState<Lawyer | null>(null);
  const [loading, setLoading] = useState(true);
  const scrollY = useSharedValue(0);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const l = await api<Lawyer>(`/lawyers/${id}`);
        setLawyer(l);
      } catch (e) {
        console.warn(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const imageStyle = useAnimatedStyle(() => {
    const scale = interpolate(scrollY.value, [-200, 0], [1.5, 1], "clamp");
    const translateY = interpolate(scrollY.value, [0, HEADER_HEIGHT], [0, -HEADER_HEIGHT / 3], "clamp");
    return { transform: [{ scale }, { translateY }] };
  });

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

  const canBook = user?.role === "client";

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <Animated.View style={[styles.heroWrap, imageStyle]}>
        <Image source={{ uri: lawyer.avatar_url }} style={styles.heroImg} contentFit="cover" />
        <LinearGradient
          colors={["rgba(0,0,0,0.0)", "rgba(0,0,0,0.6)"]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <SafeAreaView style={styles.topBar} edges={["top"]}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Feather name="chevron-left" size={22} color="#fff" />
        </Pressable>
        <Pressable style={styles.iconBtn}>
          <Feather name="bookmark" size={20} color="#fff" />
        </Pressable>
      </SafeAreaView>

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: HEADER_HEIGHT - 40, paddingBottom: 120 }}
      >
        <View style={styles.body}>
          <Animated.View entering={FadeInDown.duration(500)}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{lawyer.full_name}</Text>
              {lawyer.verified ? (
                <View style={styles.verifiedBadge}>
                  <Feather name="check" size={12} color="#fff" />
                </View>
              ) : null}
            </View>
            <Text style={styles.specs}>{lawyer.specializations.join(" · ")}</Text>

            <View style={styles.statsRow}>
              <Stat icon="star" value={lawyer.rating.toFixed(1)} sub={`${lawyer.review_count} yorum`} />
              <View style={styles.divider} />
              <Stat icon="briefcase" value={`${lawyer.years_experience}+`} sub="yıl deneyim" />
              <View style={styles.divider} />
              <Stat icon="map-pin" value={lawyer.city} sub="şehir" />
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(120)}>
            <Text style={styles.sectionTitle}>Hakkında</Text>
            <Text style={styles.bio}>{lawyer.bio}</Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(180)}>
            <Text style={styles.sectionTitle}>Uzmanlık Alanları</Text>
            <View style={styles.tagWrap}>
              {lawyer.specializations.map((s) => (
                <View key={s} style={styles.tag}>
                  <Text style={styles.tagText}>{s}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(240)}>
            <Text style={styles.sectionTitle}>Detaylar</Text>
            <Row icon="hash" label="Baro Sicil No" value={lawyer.bar_number ?? "—"} />
            <Row icon="globe" label="Diller" value={lawyer.languages.join(", ")} />
            <Row
              icon="dollar-sign"
              label="Saatlik Ücret"
              value={`₺ ${lawyer.hourly_rate.toLocaleString("tr-TR")}`}
            />
          </Animated.View>
        </View>
      </Animated.ScrollView>

      <SafeAreaView style={styles.bottomBar} edges={["bottom"]}>
        <View style={styles.bottomInner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.priceLabel}>Saatlik ücret</Text>
            <Text style={styles.priceValue}>
              ₺ {lawyer.hourly_rate.toLocaleString("tr-TR")}
            </Text>
          </View>
          {canBook ? (
            <Button
              label="Randevu Al"
              onPress={() =>
                router.push({ pathname: "/book/[lawyerId]", params: { lawyerId: lawyer.id } })
              }
              testID="lawyer-book-btn"
              style={{ flex: 1.4 }}
            />
          ) : (
            <Button
              label="Mesaj At"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: "/chat/[id]",
                  params: { id: lawyer.user_id, name: lawyer.full_name },
                })
              }
              style={{ flex: 1.4 }}
            />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const Stat: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  value: string;
  sub: string;
}> = ({ icon, value, sub }) => (
  <View style={styles.stat}>
    <Feather name={icon} size={14} color={colors.primary} />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statSub}>{sub}</Text>
  </View>
);

const Row: React.FC<{ icon: keyof typeof Feather.glyphMap; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <View style={styles.row}>
    <View style={styles.rowIcon}>
      <Feather name={icon} size={16} color={colors.textPrimary} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  heroWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_HEIGHT,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  heroImg: { width, height: HEADER_HEIGHT },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    marginTop: -28,
  },
  nameRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  name: { ...typography.h2, color: colors.textPrimary, flexShrink: 1 },
  verifiedBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  specs: { ...typography.body2, color: colors.textSecondary, marginTop: 4 },
  statsRow: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginTop: spacing.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  stat: { flex: 1, alignItems: "center" },
  statValue: { ...typography.h4, color: colors.textPrimary, marginTop: 4 },
  statSub: { ...typography.caption, color: colors.textTertiary },
  divider: { width: 1, height: 32, backgroundColor: colors.border },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.xl, marginBottom: spacing.sm },
  bio: { ...typography.body1, color: colors.textSecondary, lineHeight: 26 },
  tagWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagText: { ...typography.body2Bold, color: colors.textPrimary },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { ...typography.caption, color: colors.textTertiary },
  rowValue: { ...typography.body2Bold, color: colors.textPrimary, marginTop: 2 },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadows.lg,
  },
  bottomInner: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  priceLabel: { ...typography.caption, color: colors.textTertiary },
  priceValue: { ...typography.h3, color: colors.primary, marginTop: 2 },
});

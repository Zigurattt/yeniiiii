import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Lawyer } from "../api";
import { colors, motion, radii, shadows, spacing, typography } from "../theme";

type Props = {
  lawyer: Lawyer;
  onPress?: () => void;
  index?: number;
  testID?: string;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const LawyerCard: React.FC<Props> = ({ lawyer, onPress, index = 0, testID }) => {
  const scale = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View entering={FadeInDown.delay(index * 50).springify().damping(15)}>
      <AnimatedPressable
        testID={testID}
        onPress={onPress}
        onPressIn={() => (scale.value = withSpring(0.98, motion.spring))}
        onPressOut={() => (scale.value = withSpring(1, motion.spring))}
        style={[styles.card, aStyle]}
      >
        <Image source={{ uri: lawyer.avatar_url }} style={styles.avatar} contentFit="cover" />
        <View style={styles.body}>
          <View style={styles.headerRow}>
            <Text style={styles.name} numberOfLines={1}>
              {lawyer.full_name}
            </Text>
            {lawyer.verified ? (
              <Feather name="check-circle" size={14} color={colors.primary} />
            ) : null}
          </View>
          <Text style={styles.spec} numberOfLines={1}>
            {lawyer.specializations.slice(0, 2).join(" · ")}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.meta}>
              <Feather name="map-pin" size={12} color={colors.textTertiary} />
              <Text style={styles.metaText}>{lawyer.city}</Text>
            </View>
            <View style={styles.meta}>
              <Feather name="star" size={12} color={colors.primary} />
              <Text style={styles.metaText}>
                {lawyer.rating.toFixed(1)} ({lawyer.review_count})
              </Text>
            </View>
            <View style={styles.meta}>
              <Feather name="briefcase" size={12} color={colors.textTertiary} />
              <Text style={styles.metaText}>{lawyer.years_experience} yıl</Text>
            </View>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Saatlik</Text>
            <Text style={styles.price}>{lawyer.hourly_rate.toLocaleString("tr-TR")} ₺</Text>
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
  },
  body: { flex: 1, marginLeft: spacing.md, justifyContent: "space-between" },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { ...typography.h4, color: colors.textPrimary, flexShrink: 1 },
  spec: { ...typography.body2, color: colors.textSecondary, marginTop: 2 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", marginTop: spacing.sm, gap: 12 },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { ...typography.caption, color: colors.textSecondary },
  priceRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  priceLabel: { ...typography.caption, color: colors.textTertiary },
  price: { ...typography.h4, color: colors.primary },
});

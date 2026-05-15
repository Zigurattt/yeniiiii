// Shared layout / utility components for the AI tool screens.
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/src/components/Button";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

export const AIPageHeader: React.FC<{
  title: string;
  subtitle?: string;
  icon: keyof typeof Feather.glyphMap;
}> = ({ title, subtitle, icon }) => {
  const router = useRouter();
  return (
    <View style={styles.headerWrap}>
      <Pressable
        onPress={() => router.back()}
        style={styles.backBtn}
        testID="ai-back-btn"
        hitSlop={8}
      >
        <Feather name="chevron-left" size={22} color={colors.textPrimary} />
      </Pressable>
      <View style={styles.iconBubble}>
        <Feather name={icon} size={20} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
};

export const AIResultBlock: React.FC<{ content: string; loading?: boolean }> = ({
  content,
  loading,
}) => {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    await Clipboard.setStringAsync(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  if (loading) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>AI çalışıyor, lütfen bekleyin…</Text>
      </View>
    );
  }
  if (!content) return null;
  return (
    <Animated.View entering={FadeInDown} style={styles.resultBox}>
      <View style={styles.resultHeader}>
        <Feather name="check-circle" size={16} color={colors.success} />
        <Text style={styles.resultTitle}>Sonuç</Text>
        <Pressable onPress={onCopy} hitSlop={6} style={{ marginLeft: "auto" }} testID="copy-result-btn">
          <Feather
            name={copied ? "check" : "copy"}
            size={16}
            color={copied ? colors.success : colors.textSecondary}
          />
        </Pressable>
      </View>
      <Text selectable style={styles.resultText}>
        {content}
      </Text>
    </Animated.View>
  );
};

export const AIToolScreen: React.FC<{
  title: string;
  subtitle?: string;
  icon: keyof typeof Feather.glyphMap;
  submitLabel: string;
  onSubmit: () => Promise<void>;
  result: string;
  loading: boolean;
  children: React.ReactNode;
}> = ({ title, subtitle, icon, submitLabel, onSubmit, result, loading, children }) => {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <AIPageHeader title={title} subtitle={subtitle} icon={icon} />
          <View style={{ marginTop: spacing.lg }}>{children}</View>
          <Button
            label={submitLabel}
            onPress={onSubmit}
            loading={loading}
            fullWidth
            testID="ai-submit-btn"
            style={{ marginTop: spacing.lg }}
          />
          <AIResultBlock content={result} loading={loading && !result} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  headerWrap: { gap: spacing.sm },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  iconBubble: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...typography.h2, color: colors.textPrimary },
  subtitle: { ...typography.body2, color: colors.textSecondary, maxWidth: 360 },
  loadingBox: {
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingVertical: spacing.xl,
    alignItems: "center",
    ...shadows.sm,
  },
  loadingText: { ...typography.body2, color: colors.textSecondary, marginTop: spacing.sm },
  resultBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: "#FBFBFB",
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.sm,
  },
  resultTitle: { ...typography.body2Bold, color: colors.textPrimary },
  resultText: { ...typography.body2, color: colors.textPrimary, lineHeight: 22 },
});

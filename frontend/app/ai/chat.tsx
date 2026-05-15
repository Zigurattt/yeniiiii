import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, AIResponse } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, spacing, typography } from "@/src/theme";

type Msg = { id: string; role: "user" | "ai"; text: string; ts: number };

export default function AIChatScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: "intro",
      role: "ai",
      text:
        user?.role === "client"
          ? "Merhaba! Ben Avukatımdan AI asistanınızım. Hukuki sorularınızda size yardım edebilirim. Acil durumlarda mutlaka bir avukata danışın."
          : "Merhaba meslektaşım. Türk Hukuku alanında uzman bir AI asistanım. Mevzuat, içtihat ve dilekçe konularında destek olabilirim.",
      ts: Date.now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const sessionRef = useRef(`chat-${Date.now()}`);
  const listRef = useRef<FlatList<Msg>>(null);

  const send = async () => {
    const t = input.trim();
    if (!t || loading) return;
    const um: Msg = { id: `u-${Date.now()}`, role: "user", text: t, ts: Date.now() };
    setMessages((m) => [...m, um]);
    setInput("");
    setLoading(true);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      const r = await api<AIResponse>("/ai/chat", {
        method: "POST",
        body: {
          session_id: sessionRef.current,
          message: t,
          role_context: user?.role ?? "client",
        },
      });
      const aim: Msg = { id: `a-${Date.now()}`, role: "ai", text: r.content, ts: Date.now() };
      setMessages((m) => [...m, aim]);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    } catch (e: any) {
      setMessages((m) => [
        ...m,
        { id: `e-${Date.now()}`, role: "ai", text: `Hata: ${e.message}`, ts: Date.now() },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} testID="chat-back-btn">
            <Feather name="chevron-left" size={22} color={colors.textPrimary} />
          </Pressable>
          <View style={styles.iconBubble}>
            <Feather name="message-square" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Hukuki Asistan</Text>
            <Text style={styles.subtitle}>Claude Sonnet 4.5 • Türkçe</Text>
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
          renderItem={({ item }) => (
            <View
              style={[
                styles.bubble,
                item.role === "user" ? styles.bubbleUser : styles.bubbleAI,
              ]}
            >
              <Text style={item.role === "user" ? styles.bubbleTextUser : styles.bubbleText} selectable>
                {item.text}
              </Text>
            </View>
          )}
          ListFooterComponent={
            loading ? (
              <View style={[styles.bubble, styles.bubbleAI, { flexDirection: "row", gap: 8 }]}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.bubbleText}>Düşünüyor…</Text>
              </View>
            ) : null
          }
        />

        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Sorunu yaz…"
            placeholderTextColor={colors.textTertiary}
            style={styles.input}
            multiline
            testID="chat-input"
          />
          <Pressable
            onPress={send}
            disabled={!input.trim() || loading}
            style={({ pressed }) => [
              styles.sendBtn,
              (!input.trim() || loading) && { opacity: 0.5 },
              pressed && { opacity: 0.7 },
            ]}
            testID="chat-send-btn"
          >
            <Feather name="send" size={18} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(122,31,43,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...typography.h4, color: colors.textPrimary },
  subtitle: { ...typography.caption, color: colors.textSecondary },
  bubble: { padding: spacing.sm, borderRadius: radii.lg, maxWidth: "85%" },
  bubbleAI: { backgroundColor: colors.surface, alignSelf: "flex-start" },
  bubbleUser: { backgroundColor: colors.primary, alignSelf: "flex-end" },
  bubbleText: { ...typography.body2, color: colors.textPrimary, lineHeight: 20 },
  bubbleTextUser: { ...typography.body2, color: "#fff", lineHeight: 20 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: spacing.md,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    ...typography.body2,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});

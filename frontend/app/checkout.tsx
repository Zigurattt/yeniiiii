import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, CheckoutInit } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, radii, shadows, spacing, typography } from "@/src/theme";

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    amount?: string;
    title?: string;
    purpose?: string;
    item_name?: string;
    appointment_id?: string;
  }>();
  const { user, isDemo } = useAuth();
  const [init, setInit] = useState<CheckoutInit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const webRef = useRef<WebView>(null);

  const amount = Number(params.amount ?? 100);
  const title = String(params.title ?? "Hizmet Ücreti");

  useEffect(() => {
    (async () => {
      if (isDemo) {
        setError("Demo modunda gerçek ödeme yapılamaz.");
        setLoading(false);
        return;
      }
      try {
        const r = await api<CheckoutInit>("/iyzico/initialize", {
          method: "POST",
          body: {
            customer_id: user?.id ?? "guest",
            customer_email: user?.email ?? "guest@avukatimdan.test",
            customer_name: user?.full_name ?? "Misafir Kullanıcı",
            customer_phone: user?.phone ?? "+905550000000",
            price: amount,
            paid_price: amount,
            items: [
              {
                name: String(params.item_name ?? title),
                price: amount,
                category: params.purpose === "subscription" ? "Abonelik" : "Hukuki Hizmet",
              },
            ],
            purpose: params.purpose ?? "appointment",
            metadata: { appointment_id: params.appointment_id || null },
          },
        });
        setInit(r);
      } catch (e: any) {
        setError(e.message || "Ödeme başlatılamadı");
      } finally {
        setLoading(false);
      }
    })();
  }, [user, isDemo]);

  const handleMessage = async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data?.type === "IYZICO_CALLBACK" && data?.token && init) {
        const r = await api<any>("/iyzico/retrieve", {
          method: "POST",
          body: { token: data.token, conversation_id: init.conversation_id },
        });
        const ok = r.payment_status === "SUCCESS";
        setResult({
          ok,
          message: ok
            ? `Ödeme başarılı! Tutar: ₺${r.paid_price}`
            : `Ödeme başarısız: ${r.error_message ?? "bilinmeyen hata"}`,
        });
      }
    } catch (e: any) {
      console.warn("checkout msg parse failed", e);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <Header onBack={() => router.back()} title={title} amount={amount} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Iyzico ile bağlanılıyor…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || result) {
    const ok = result?.ok ?? false;
    return (
      <SafeAreaView style={styles.safe}>
        <Header onBack={() => router.back()} title={title} amount={amount} />
        <View style={styles.center}>
          <View
            style={[
              styles.resultIcon,
              { backgroundColor: ok ? colors.success : colors.error },
            ]}
          >
            <Feather name={ok ? "check" : "x"} size={32} color="#fff" />
          </View>
          <Text style={styles.resultTitle}>{ok ? "Başarılı" : "Bilgi"}</Text>
          <Text style={styles.resultText}>{result?.message ?? error}</Text>
          <Pressable onPress={() => router.back()} style={styles.actionBtn} testID="checkout-done-btn">
            <Text style={styles.actionBtnText}>Geri Dön</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!init) return null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <Header onBack={() => router.back()} title={title} amount={amount} />
      <View style={styles.testCardBox}>
        <Text style={styles.testCardTitle}>Sandbox Test Kartı</Text>
        <Text style={styles.testCardText}>
          Kart: 5528 7900 0000 0008 • Son: 12/30 • CVC: 123
        </Text>
      </View>
      <WebView
        ref={webRef}
        source={{ uri: init.payment_page_url }}
        onMessage={handleMessage}
        startInLoadingState
        style={{ flex: 1 }}
        renderLoading={() => (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        )}
        injectedJavaScript={`
          (function(){
            try {
              window.addEventListener('iyziPaymentResult', function(e){
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'IYZICO_CALLBACK', token: e.detail?.token || '' }));
              });
            } catch (err) {}
            true;
          })();
        `}
        onNavigationStateChange={(state) => {
          if (state.url && state.url.includes("/api/iyzico/callback")) {
            try {
              const url = new URL(state.url);
              const token = url.searchParams.get("token") || "";
              if (token && init) {
                api<any>("/iyzico/retrieve", {
                  method: "POST",
                  body: { token, conversation_id: init.conversation_id },
                })
                  .then((r) => {
                    const ok = r.payment_status === "SUCCESS";
                    setResult({
                      ok,
                      message: ok
                        ? `Ödeme başarılı! Tutar: ₺${r.paid_price}`
                        : `Ödeme başarısız: ${r.error_message ?? "bilinmeyen hata"}`,
                    });
                  })
                  .catch((e) =>
                    setResult({ ok: false, message: e.message || "Doğrulama başarısız" }),
                  );
              }
            } catch {
              // ignore
            }
          }
        }}
      />
    </SafeAreaView>
  );
}

const Header: React.FC<{ onBack: () => void; title: string; amount: number }> = ({
  onBack,
  title,
  amount,
}) => (
  <View style={styles.header}>
    <Pressable onPress={onBack} style={styles.backBtn} testID="checkout-back-btn" hitSlop={8}>
      <Feather name="chevron-left" size={22} color={colors.textPrimary} />
    </Pressable>
    <View style={{ flex: 1 }}>
      <Text style={styles.headerTitle}>{title}</Text>
      <Text style={styles.headerAmount}>₺{amount.toLocaleString("tr-TR")}</Text>
    </View>
    <View style={styles.brandPill}>
      <Text style={styles.brandPillText}>iyzico</Text>
    </View>
  </View>
);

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
  headerTitle: { ...typography.body2Bold, color: colors.textPrimary },
  headerAmount: { ...typography.h3, color: colors.primary, marginTop: 2 },
  brandPill: {
    backgroundColor: "#1E40AF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  brandPillText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  loadingText: { ...typography.body2, color: colors.textSecondary, marginTop: spacing.md },
  testCardBox: {
    backgroundColor: "#FFF8E1",
    borderBottomWidth: 1,
    borderBottomColor: "#F0C36D",
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  testCardTitle: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#9A6B00", letterSpacing: 1 },
  testCardText: { ...typography.caption, color: "#9A6B00", marginTop: 2 },
  resultIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  resultTitle: { ...typography.h2, color: colors.textPrimary, marginTop: spacing.sm },
  resultText: { ...typography.body1, color: colors.textSecondary, textAlign: "center", marginTop: 8, maxWidth: 320 },
  actionBtn: {
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: radii.lg,
    ...shadows.sm,
  },
  actionBtnText: { color: "#fff", ...typography.button },
});

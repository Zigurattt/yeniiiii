// Biometric auth wrapper – Face ID / Touch ID / Android fingerprint.
// Uses expo-local-authentication. Stores enrollment preference in storage.
import * as LocalAuth from "expo-local-authentication";
import { storage } from "@/src/utils/storage";

const ENABLED_KEY = "avk_biometric_enabled";

export type BiometricCapability = {
  hardware: boolean;
  enrolled: boolean;
  types: ("face" | "fingerprint" | "iris" | "other")[];
  primaryLabel: string;
};

export async function getBiometricCapability(): Promise<BiometricCapability> {
  try {
    const hardware = await LocalAuth.hasHardwareAsync();
    const enrolled = await LocalAuth.isEnrolledAsync();
    const supported = await LocalAuth.supportedAuthenticationTypesAsync();
    const types = supported.map(mapType);
    const primaryLabel = types.includes("face")
      ? "Face ID"
      : types.includes("fingerprint")
      ? "Touch ID / Parmak İzi"
      : types.includes("iris")
      ? "Iris"
      : "Biyometrik";
    return { hardware, enrolled, types, primaryLabel };
  } catch {
    return { hardware: false, enrolled: false, types: [], primaryLabel: "Biyometrik" };
  }
}

function mapType(t: LocalAuth.AuthenticationType): "face" | "fingerprint" | "iris" | "other" {
  if (t === LocalAuth.AuthenticationType.FACIAL_RECOGNITION) return "face";
  if (t === LocalAuth.AuthenticationType.FINGERPRINT) return "fingerprint";
  if (t === LocalAuth.AuthenticationType.IRIS) return "iris";
  return "other";
}

export async function authenticate(prompt: string = "Avukatımdan'a giriş"): Promise<boolean> {
  try {
    const res = await LocalAuth.authenticateAsync({
      promptMessage: prompt,
      cancelLabel: "İptal",
      fallbackLabel: "Şifre kullan",
      disableDeviceFallback: false,
    });
    return res.success;
  } catch {
    return false;
  }
}

export async function setBiometricEnabled(v: boolean): Promise<void> {
  await storage.setItem<boolean>(ENABLED_KEY, v);
}

export async function isBiometricEnabled(): Promise<boolean> {
  const v = await storage.getItem<boolean>(ENABLED_KEY, false);
  return Boolean(v);
}

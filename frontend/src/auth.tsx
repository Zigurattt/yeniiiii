import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  api,
  AuthResponse,
  clearToken,
  getToken,
  setToken,
  User,
} from "./api";
import { endDemo, getDemoUser, startDemo as startDemoFn } from "./demo";
import { authenticate, isBiometricEnabled, setBiometricEnabled } from "./biometric";

type AuthState = {
  user: User | null;
  loading: boolean;
  isDemo: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: {
    email: string;
    password: string;
    full_name: string;
    role: "client" | "lawyer";
    phone?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  startDemo: (role: "client" | "lawyer") => Promise<void>;
  biometricEnabled: boolean;
  enableBiometric: (v: boolean) => Promise<void>;
  reauthBiometric: () => Promise<boolean>;
};

const AuthCtx = createContext<AuthState | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(false);

  const refresh = useCallback(async () => {
    // 1) Check demo mode first
    const demo = await getDemoUser();
    if (demo) {
      setUser(demo);
      setIsDemo(true);
      return;
    }
    setIsDemo(false);
    const t = await getToken();
    if (!t) {
      setUser(null);
      return;
    }
    try {
      const me = await api<User>("/auth/me");
      setUser(me);
    } catch {
      await clearToken();
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await refresh();
      const b = await isBiometricEnabled();
      setBioEnabled(b);
      setLoading(false);
    })();
  }, [refresh]);

  const signIn = useCallback(async (email: string, password: string) => {
    await endDemo();
    const r = await api<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    await setToken(r.access_token);
    setUser(r.user);
    setIsDemo(false);
  }, []);

  const signUp = useCallback(
    async (data: {
      email: string;
      password: string;
      full_name: string;
      role: "client" | "lawyer";
      phone?: string;
    }) => {
      await endDemo();
      const r = await api<AuthResponse>("/auth/register", {
        method: "POST",
        body: data,
      });
      await setToken(r.access_token);
      setUser(r.user);
      setIsDemo(false);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await clearToken();
    await endDemo();
    setUser(null);
    setIsDemo(false);
  }, []);

  const startDemo = useCallback(async (role: "client" | "lawyer") => {
    await clearToken();
    const u = await startDemoFn(role);
    setUser(u);
    setIsDemo(true);
  }, []);

  const enableBiometric = useCallback(async (v: boolean) => {
    if (v) {
      const ok = await authenticate("Biyometrik girişi etkinleştirmek için doğrulayın");
      if (!ok) return;
    }
    await setBiometricEnabled(v);
    setBioEnabled(v);
  }, []);

  const reauthBiometric = useCallback(async () => {
    return authenticate("Avukatımdan'a geri dönmek için doğrulayın");
  }, []);

  return (
    <AuthCtx.Provider
      value={{
        user,
        loading,
        isDemo,
        signIn,
        signUp,
        signOut,
        refresh,
        startDemo,
        biometricEnabled: bioEnabled,
        enableBiometric,
        reauthBiometric,
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

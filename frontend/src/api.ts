// API client wrapper for Avukatımdan backend.
// Stores token via @/src/utils/storage.secureSet (NEVER direct SecureStore).
import { storage } from "@/src/utils/storage";

const RAW_BASE = process.env.EXPO_PUBLIC_BACKEND_URL ?? "";
export const API_BASE = `${RAW_BASE.replace(/\/$/, "")}/api`;

const TOKEN_KEY = "avk_token";

type Json = Record<string, unknown> | unknown[] | null;

async function authHeader(): Promise<Record<string, string>> {
  const token = await storage.secureGet<string>(TOKEN_KEY, "");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function setToken(token: string) {
  await storage.secureSet(TOKEN_KEY, token);
}

export async function clearToken() {
  await storage.secureRemove(TOKEN_KEY);
}

export async function getToken(): Promise<string | null> {
  const t = await storage.secureGet<string>(TOKEN_KEY, "");
  return t && t.length > 0 ? t : null;
}

type RequestOpts = {
  method?: string;
  body?: Json;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

export async function api<T = any>(path: string, opts: RequestOpts = {}): Promise<T> {
  const { method = "GET", body, signal, headers: extra = {} } = opts;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(await authHeader()),
    ...extra,
  };
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });
  const text = await res.text();
  let parsed: any = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }
  if (!res.ok) {
    const detail =
      (parsed && typeof parsed === "object" && (parsed.detail || parsed.message)) ||
      `HTTP ${res.status}`;
    throw new Error(String(detail));
  }
  return parsed as T;
}

// ── Types ─────────────────────────────────────────────────────────────────────
export type Role = "client" | "lawyer";

export type User = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  phone?: string | null;
  avatar_url?: string | null;
  created_at: string;
  two_factor_enabled?: boolean;
  verified?: boolean;
  demo_mode?: boolean;
};

export type Lawyer = {
  id: string;
  user_id: string;
  full_name: string;
  bio: string;
  specializations: string[];
  city: string;
  years_experience: number;
  hourly_rate: number;
  rating: number;
  review_count: number;
  avatar_url: string;
  bar_number?: string | null;
  languages: string[];
  verified: boolean;
};

export type Appointment = {
  id: string;
  client_id: string;
  lawyer_id: string;
  client_name: string;
  lawyer_name: string;
  lawyer_avatar?: string | null;
  scheduled_at: string;
  consultation_type: "online" | "office";
  status: "pending" | "confirmed" | "completed" | "cancelled";
  fee: number;
  notes?: string | null;
  created_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  receiver_id: string;
  text: string;
  created_at: string;
  read: boolean;
};

export type ConversationSummary = {
  user_id: string;
  full_name: string;
  avatar_url?: string | null;
  role: Role;
  last_message?: string | null;
  last_at?: string | null;
  unread: number;
};

export type Notif = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  created_at: string;
};

export type AuthResponse = { access_token: string; token_type: string; user: User };

export type Case = {
  id: string;
  title: string;
  case_type: string;
  description?: string | null;
  status: "draft" | "open" | "in_progress" | "hearing" | "closed" | "archived";
  lawyer_id?: string | null;
  lawyer_name?: string | null;
  client_id?: string | null;
  client_name?: string | null;
  court?: string | null;
  case_number?: string | null;
  next_hearing_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type DocTemplate = {
  id: string;
  name: string;
  category: string;
  icon: string;
};

export type SubscriptionPackage = {
  id: string;
  name: string;
  price: number;
  period: string;
  features: string[];
  popular: boolean;
};

export type Verification = {
  id: string;
  user_id: string;
  bar_number: string;
  bar_city: string;
  full_name: string;
  phone: string;
  status: "pending" | "approved" | "rejected";
  submitted_at: string;
  reviewed_at?: string | null;
  reviewer_note?: string | null;
};

export type AIResponse = {
  content: string;
  session_id: string;
  generated_at: string;
};

export type CheckoutInit = {
  status: string;
  conversation_id: string;
  checkout_form_token: string;
  payment_page_url: string;
  order_id: string;
};

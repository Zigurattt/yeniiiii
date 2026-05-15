// Demo mode: mock user + state stored locally, browser without real backend auth.
import { storage } from "@/src/utils/storage";
import type { User } from "@/src/api";

const DEMO_KEY = "avk_demo_user";

export const DEMO_LAWYER: User = {
  id: "demo-lawyer",
  email: "demo-lawyer@avukatimdan.test",
  full_name: "Av. Demo Hesap",
  role: "lawyer",
  phone: "+90 555 000 0000",
  avatar_url:
    "https://images.unsplash.com/photo-1556157382-97eda2d62296?w=400",
  created_at: new Date().toISOString(),
  demo_mode: true,
  verified: false,
};

export const DEMO_CLIENT: User = {
  id: "demo-client",
  email: "demo-muvekkil@avukatimdan.test",
  full_name: "Demo Müvekkil",
  role: "client",
  phone: "+90 555 111 2233",
  avatar_url: null,
  created_at: new Date().toISOString(),
  demo_mode: true,
};

export async function startDemo(role: "client" | "lawyer"): Promise<User> {
  const u = role === "lawyer" ? DEMO_LAWYER : DEMO_CLIENT;
  await storage.setItem<string>(DEMO_KEY, JSON.stringify(u));
  return u;
}

export async function endDemo(): Promise<void> {
  await storage.removeItem(DEMO_KEY);
}

export async function getDemoUser(): Promise<User | null> {
  const raw = await storage.getItem<string>(DEMO_KEY, "");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

// Mock collections used while in demo mode
export const demoLawyers = [
  {
    id: "d1",
    user_id: "d1",
    full_name: "Av. Demo Elif Demir",
    bio: "Aile ve miras hukukunda 12 yıl",
    specializations: ["Aile Hukuku", "Miras", "Boşanma"],
    city: "İstanbul",
    years_experience: 12,
    hourly_rate: 2500,
    rating: 4.9,
    review_count: 184,
    avatar_url: "https://images.unsplash.com/photo-1662104935883-e9dd0619eaba?w=400",
    bar_number: "İST-23445",
    languages: ["Türkçe"],
    verified: true,
  },
  {
    id: "d2",
    user_id: "d2",
    full_name: "Av. Demo Mehmet Yılmaz",
    bio: "Ceza hukuku uzmanı.",
    specializations: ["Ceza Hukuku"],
    city: "Ankara",
    years_experience: 18,
    hourly_rate: 3200,
    rating: 4.8,
    review_count: 256,
    avatar_url: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400",
    bar_number: "ANK-12889",
    languages: ["Türkçe"],
    verified: true,
  },
];

export const demoCases = [
  {
    id: "k1",
    title: "Yılmaz vs ABC AŞ",
    case_type: "İş Hukuku",
    status: "open" as const,
    lawyer_name: "Av. Demo Hesap",
    client_name: "Ahmet Yılmaz",
    next_hearing_at: "2026-06-12T10:00:00Z",
    updated_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  },
  {
    id: "k2",
    title: "Demir Boşanma",
    case_type: "Aile",
    status: "hearing" as const,
    lawyer_name: "Av. Demo Hesap",
    client_name: "Ayşe Demir",
    next_hearing_at: "2026-05-30T13:30:00Z",
    updated_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  },
];

export const demoAppointments = [
  {
    id: "a1",
    client_id: "demo-client",
    lawyer_id: "demo-lawyer",
    client_name: "Demo Müvekkil",
    lawyer_name: "Av. Demo Hesap",
    lawyer_avatar: DEMO_LAWYER.avatar_url,
    scheduled_at: new Date(Date.now() + 86400000).toISOString(),
    consultation_type: "online" as const,
    status: "confirmed" as const,
    fee: 2500,
    notes: "İlk görüşme",
    created_at: new Date().toISOString(),
  },
];

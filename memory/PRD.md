# Avukatımdan – Product Requirements Document

## Vision
Türkiye'nin en güvenilir avukat-müvekkil eşleştirme ve hukuk asistan platformu mobil uygulaması. Web tarafındaki Lovable projesi mobil React Native Expo uygulamasına dönüştürülmüştür.

## Tech Stack
- **Frontend**: Expo SDK 54, React Native 0.81.5, expo-router 6, TypeScript
- **Backend**: FastAPI (Python 3.11), Motor (MongoDB async), JWT auth
- **AI**: Emergent LLM Key + Claude Sonnet 4.5 (`emergentintegrations` library)
- **Payments**: Iyzico Sandbox (CheckoutForm hosted)
- **Auth**: Custom JWT (Bearer token) + opsiyonel biometric (expo-local-authentication)
- **Storage**: Local MongoDB (default in pod)

## User Roles
1. **client (Müvekkil)** – Avukat arar, dava açar, randevu alır, mesajlaşır, öder.
2. **lawyer (Avukat)** – Müvekkilleri yönetir, AI araçları kullanır, dilekçe üretir, doğrulama talep eder.
3. **admin** – Backend-only role: `X-Admin-Key` header ile baro sicil doğrulamalarını onaylar/reddeder.

## Core Flow
1. Welcome → Role select (Müvekkil/Avukat) → Hesap Oluştur / Giriş / Demo olarak gez
2. Login sonrası biyometrik aktif edilebilir (Face ID/Touch ID/Parmak izi)
3. (Tabs): Home, Search, Appointments, Messages, Profile
4. Profile → AI Tools, Cases, Verification, 2FA, Subscription, Earnings (lawyer), Payments (client), Admin

## Implemented Endpoints
- `/api/auth/*` (existing) — register, login, me, logout
- `/api/lawyers`, `/api/lawyer/stats` — discovery
- `/api/appointments`, `/api/messages`, `/api/notifications` (existing)
- `/api/ai/petition` — Dilekçe oluştur
- `/api/ai/case-law` — Emsal karar ara
- `/api/ai/contract-analysis` — Sözleşme analizi
- `/api/ai/academic-brief` — Akademik bilgi notu
- `/api/ai/transcript-verify` — Transkript doğrula
- `/api/ai/chat` — Hukuki asistan (multi-turn)
- `/api/ai/templates` — Dilekçe şablonları listesi
- `/api/iyzico/initialize` — Iyzico CheckoutForm başlat
- `/api/iyzico/retrieve` — Ödeme doğrulama
- `/api/iyzico/callback` — Browser callback target
- `/api/cases` (CRUD) — Davalar
- `/api/verification/submit`, `/api/verification/me` — Baro sicil doğrulama
- `/api/2fa/enable`, `/api/2fa/verify`, `/api/2fa/disable`, `/api/2fa/status` — Email OTP 2FA
- `/api/admin/stats`, `/api/admin/verifications` — Admin moderation
- `/api/subscriptions/packages` — Abonelik paketleri
- `/api/lawyer/earnings` — Haftalık kazanç
- `/api/demo/data/{lawyer|client}` — Demo mock data

## Implemented Screens (frontend/app/)
- `welcome.tsx` — Role seçimi + Demo gez butonu
- `login.tsx`, `register.tsx` — Auth
- `(tabs)/home.tsx`, `search.tsx`, `appointments.tsx`, `messages.tsx`, `profile.tsx`
- `lawyer/[id].tsx`, `book/[lawyerId].tsx`, `chat/[id].tsx`, `notifications.tsx`
- `ai/index.tsx`, `petition.tsx`, `case-law.tsx`, `contract.tsx`, `brief.tsx`, `transcript.tsx`, `chat.tsx`, `templates.tsx`
- `cases/index.tsx`, `new.tsx`, `[id].tsx`
- `verification.tsx` — Baro sicil
- `two-factor.tsx` — 2FA
- `subscription.tsx` — Paketler
- `finance.tsx` — Lawyer earnings
- `checkout.tsx` — Iyzico WebView
- `payments.tsx` — Client ödeme geçmişi (mock data)
- `admin.tsx` — Admin paneli

## Frontend Utilities (src/)
- `api.ts` — fetch helper + types
- `auth.tsx` — Auth context with demo + biometric
- `biometric.ts` — Face ID / Touch ID wrapper
- `demo.ts` — Mock data + demo state
- `theme.ts` — Colors, typography, spacing, shadows (existing)
- `components/Button.tsx`, `Input.tsx`, `LawyerCard.tsx`, `AIToolKit.tsx`

## Brand
- Primary: `#7A1F2B` (Burgundy red)
- Typography: Cormorant Garamond (headings) + Inter (body)
- Mobile-first, gesture-driven, premium legal aesthetic.

## Constraints / TODO
- Iyzico is sandbox-only; switch to production once keys are set.
- AI uses Emergent LLM Key (Claude Sonnet 4.5). Will swap to user's OpenAI/Anthropic key when provided.
- Supabase credentials are wired into .env but not used yet — could replace MongoDB if user requests.
- 2FA OTP delivery is currently in-band (`_demo_code` response); production needs SMTP/Twilio.
- File uploads (diploma, bar card) are accepted as URLs/base64 strings, no S3 bucket bound yet.

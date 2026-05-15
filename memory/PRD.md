# Avukatımdan – Product Requirements Document

## Vision
Türkiye'nin en güvenilir avukat-müvekkil eşleştirme ve hukuk asistan platformu mobil uygulaması. Web tarafındaki Lovable projesi mobil React Native Expo uygulamasına dönüştürülmüştür. Lovable'dan gelen 39.268 belge şablonu (41 hukuk alanı) backend üzerinden serve edilmektedir.

## Tech Stack
- **Frontend**: Expo SDK 54, React Native 0.81.5, expo-router 6, TypeScript
- **Backend**: FastAPI (Python 3.11), Motor (MongoDB async), JWT auth
- **AI**: Emergent LLM Key + Claude Sonnet 4.5 (`emergentintegrations` library)
- **Payments**: Iyzico Sandbox (CheckoutForm hosted)
- **Auth**: Custom JWT (Bearer token) + opsiyonel biometric (expo-local-authentication)
- **Audio**: expo-av (hearing-listener kayıt)
- **Storage**: Local MongoDB. Lovable Supabase seed sonrası DB layer Supabase'e geçecek.

## Implemented Backend Endpoints
**Auth** (existing): `/api/auth/register`, `/login`, `/me`, `/logout`
**Discovery**: `/api/lawyers`, `/api/lawyer/stats`
**Core**: `/api/appointments`, `/api/messages`, `/api/notifications`
**AI** (Claude Sonnet 4.5, retry/backoff): `/api/ai/petition`, `/case-law`, `/contract-analysis`, `/academic-brief`, `/transcript-verify`, `/chat`, `/templates`
**Iyzico**: `/api/iyzico/initialize`, `/retrieve`, `/callback`
**Cases CRUD**: `/api/cases` (full CRUD)
**Lawyer Workspace** (NEW): `/api/lawyer/clients`, `/api/lawyer/clients/{id}` (360° detail), `/api/lawyer/services` (CRUD), `/api/lawyer/hearings`, `/api/lawyer/availability` (GET+PUT), `/api/lawyer/earnings`
**Templates Library** (NEW): `/api/templates-lib/index` (41 specs), `/specializations`, `/templates` (paginated, searchable), `/templates/{id}` — Backed by 39.268 lawyer templates from Lovable.
**Verification**: `/api/verification/submit`, `/me`
**2FA**: `/api/2fa/enable`, `/verify`, `/disable`, `/status`
**Admin**: `/api/admin/stats`, `/verifications` (list, decide)
**Subscriptions**: `/api/subscriptions/packages`, `/current`
**Demo**: `/api/demo/data/{lawyer|client}`

## Implemented Screens (frontend/app/)
- **Auth**: `welcome.tsx` (with Demo button), `login.tsx`, `register.tsx`
- **Tabs**: `(tabs)/home.tsx`, `search.tsx`, `appointments.tsx`, `messages.tsx`, `profile.tsx`
- **Lawyer**: `lawyer/[id].tsx`, `book/[lawyerId].tsx`, `chat/[id].tsx`, `notifications.tsx`
- **AI Tools**: `ai/index.tsx`, `petition.tsx`, `case-law.tsx`, `contract.tsx`, `transcript.tsx`, **`hearing-listener.tsx` (NEW – audio record + AI)**, `brief.tsx`, **`mediation.tsx` (NEW)**, `chat.tsx`, `templates.tsx` (41 specs browser), **`templates/[spec].tsx` (NEW – paginated 39k template browser)**
- **Cases**: `cases/index.tsx`, `new.tsx`, `[id].tsx`
- **Clients (NEW)**: `clients/index.tsx` (Müvekkillerim), `clients/[id].tsx` (Müvekkil 360°)
- **Other (NEW)**: `services.tsx` (Hizmet Kataloğum, CRUD), `hearings.tsx` (Duruşmalar & Süreler), `availability.tsx` (Müsaitlik)
- **Money**: `subscription.tsx`, `finance.tsx`, `checkout.tsx` (Iyzico WebView), `payments.tsx`
- **Settings**: `verification.tsx`, `two-factor.tsx`, `admin.tsx`

## Brand
- Primary: `#7A1F2B` (Burgundy red), Cormorant Garamond + Inter typography.
- Demo banner: profile sayfasında demo modunda kırmızı banner görüntülenir.

## TODO (Supabase migration phase)
- Supabase tables seed: `profiles`, `lawyers`, `appointments`, `messages`, `cases`, `case_listings`, `strategy_sessions`, `payment_plan_proposals`, `document_templates` (full content).
- Swap MongoDB Motor calls to Supabase JS client in `src/api.ts`.
- Full document wizard (6-step) once template `sections` JSON is available.
- Google Calendar sync, Jitsi WebView integration.
- Whisper STT for hearing-listener audio → transcript pipeline.
- Real SMS/email OTP via Twilio/Resend.
- TBB reklam yasağı filtresi (advertisingBan.ts portu).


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

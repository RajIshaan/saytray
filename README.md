<div align="center">

# 🍽️ SayTray

**Voice-first restaurant ordering. Guests scan, talk, and order — you get a token, not a queue.**

No app · No hardware · No kiosk — just one QR code and a conversation.

</div>

---

## ✨ What is SayTray?

SayTray turns every table into a self-service ordering point. Restaurants set up their menu in minutes and print **one QR code** for the whole outlet. Diners scan it, talk to an AI voice agent in **Hindi, Hinglish, regional languages or English**, customize dishes, and place their order — without waiting in line or waving down a waiter.

Every order gets a **Token Number + Customer Name** (e.g. `#14 — Aarav`), so there's never a mix-up at pickup.

## 🎬 Features

| | |
|---|---|
| 🎙️ **Voice ordering** | Talk naturally in Hindi / Hinglish / English — cooking notes, customizations and questions included |
| 🧠 **Menu-grounded AI** | The agent answers from the restaurant's live menu — it never invents a dish |
| 📄 **One QR code** | Print it once — sticks on tables, menu cards, the wall. A scan opens ordering instantly, no sign-in |
| 🏗️ **Menu in minutes** | Type a name and a price. Category, veg flag and spice level are suggested as you type. Or scan your paper menu |
| 🔢 **Token + Name system** | Atomic daily token numbers with the guest's name — live status from placed to ready |
| 📡 **Realtime restaurant board** | Orders land the second they're placed — token, name, items, payment status |
| 👨‍🍳 **Kitchen screen** | Big tokens, live statuses, built for the line |
| 💸 **Pay per order** | No subscription. Billed by order count at month end |

## 🛠️ Tech Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind CSS 4
- **Supabase** — Auth, Postgres, Realtime (live order board)
- **Groq** — LLM (`llama-3.3-70b`) for the voice agent + `whisper-large-v3` as speech-to-text fallback
- **Wispr Flow API** — primary speech-to-text, tuned with the restaurant's dish names
- **Web Speech API** — AI voiceover for the built-in product demo

## 🚀 Getting Started

```bash
git clone <your-repo-url>
cd saytray-app
npm install
```

### 1. Set up Supabase

Create a project at [supabase.com](https://supabase.com), then run the full setup SQL from [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor. It creates the tables, the atomic `place_order` RPC, Row Level Security policies and the Realtime publication.

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in:

```env
# Supabase (Project Settings → API)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_xxx
SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxx

# Groq (console.groq.com)
GROQ_API_KEY=gsk_xxx
GROQ_MODEL=llama-3.3-70b-versatile
GROQ_VISION_MODEL=meta-llama/llama-4-scout-17b-16e-instruct
GROQ_STT_MODEL=whisper-large-v3

# Wispr Flow (optional — primary STT, falls back to Groq Whisper)
WISPRFLOW_API_KEY=fl-xxx

# Billing
NEXT_PUBLIC_BILLING_RATE=3
```

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — sign up, build a menu, grab your QR.

## 🗺️ Routes

| Route | Who | What |
|---|---|---|
| `/` | Everyone | Landing page |
| `/signup` · `/login` | Restaurants | Auth |
| `/dashboard` | Restaurant | Live orders board (realtime) |
| `/dashboard/menu` | Restaurant | Menu builder + paper-menu scan |
| `/dashboard/qr` | Restaurant | Outlet QR code |
| `/kitchen/[outletId]` | Kitchen | Big-token live kitchen screen |
| `/o/[outlet]` | Guests | Scan-to-order voice app |
| `/o/[outlet]/order/[orderId]` | Guests | Token + live order status |
| `/demo` | Everyone | Auto-playing motion-graphics product overview |

## 🐳 Run with Docker

One command — no keys needed to start:

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000). The app boots in **setup mode** (a banner explains what's missing) until real keys are provided — uncomment `env_file` in `docker-compose.yml` or pass the vars from `.env.example` to unlock Supabase and voice AI.

## 📦 Deploy

Push to GitHub → import in [Vercel](https://vercel.com) → add the env vars → deploy. Runs anywhere Next.js runs.

---

<div align="center">

**SayTray** — a token, not a queue.

</div>

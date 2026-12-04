# HealthCatch AI

Personal health tracking, multimodal Gemini clinical guidance, live browser telehealth, Firebase + Email OTP/Link verification, and Supabase-backed account governance with 14-day deletion recovery and a dual-authenticated stealth Admin Console, built on React, Vite, FastAPI, and Vercel Services.

---

## Features & Architecture

- **Dashboard & Biometrics ([DashboardApp.jsx](frontend/src/components/DashboardApp.jsx))** — track hydration, daily steps, sleep hours, mood, allergies, and medications with per-user persistence (`localStorage` scoped per UID) and a rolling 7-day SVG activity chart.
- **Multimodal AI Health Chat ([main.py](backend/main.py))** — Gemini chat (`gemini-3.5-flash-lite` primary with model fallback chain and built-in offline clinical guidance) supporting General, Symptoms, Counselor, and Nutrition modes plus file/image/PDF attachments up to 4 MB.
- **Clinical Tools** — symptom urgency triage (`/api/symptom-triage`) with critical red-flag alerts and metabolic/cardio zone calculators (`/api/health-metrics`).
- **Live Browser Telehealth & Medical Vault ([Modals.jsx](frontend/src/components/Modals.jsx))** — real `getUserMedia` camera/mic controls, screen sharing (`getDisplayMedia`), editable live visit notes saved into Medical Vault, plus uploaded file preview (`DocumentPreviewModal`) and original-file download.
- **Strict Verification Gate ([App.jsx](frontend/src/App.jsx), [LandingPage.jsx](frontend/src/components/LandingPage.jsx))** — Email/Password accounts verify via stateless HMAC-signed 6-digit OTP (`/api/auth/send-otp`, `/api/auth/verify-otp`); Google Sign-In verifies via Firebase Email Link (`sendSignInLinkToEmail`); unverified member accounts stay blocked from dashboard access while Guest Demo mode remains available for previews.
- **14-Day Account Deletion Recovery & Stealth Admin Console ([AdminConsole.jsx](frontend/src/components/AdminConsole.jsx), [schema.sql](supabase/schema.sql))** — members can delete their account with a 14-day recoverable cooldown lock screen; expired records automatically purge PII; the Admin Console sits at a hidden route (`VITE_ADMIN_PATH`, zero UI links) and requires both an allowlisted Firebase email (`ADMIN_EMAILS`) and a rate-limited server passkey (`ADMIN_PASSKEY`).

---

## Project Structure

```text
HealthCatch-AI/
├── backend/                     # Vercel Service: backend (FastAPI)
│   ├── main.py                  # Chat, triage, metrics, stateless OTP, Supabase governance & Admin APIs
│   ├── requirements.txt
│   └── .env.example             # Complete backend secret env template
├── frontend/                    # Vercel Service: frontend (Vite + React)
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminConsole.jsx # Lazy-loaded stealth operations ledger & inspector
│   │   │   ├── DashboardApp.jsx # Workspace UI (15 sections + 14d deletion request)
│   │   │   ├── LandingPage.jsx  # Landing page, OTP/Google link gate & domain diagnostics
│   │   │   ├── Modals.jsx       # Telehealth video room, Vault preview/upload, booking, SOS
│   │   │   └── ui.jsx           # Design system components & 7-day SVG activity chart
│   │   ├── utils/
│   │   │   ├── api.js           # Backend API client (chat, OTP, Supabase account & admin calls)
│   │   │   ├── storage.js       # Per-UID local persistence, profile hydration, CSV/file helpers
│   │   │   └── toast.js
│   │   ├── App.jsx              # Verification gate, 14d recovery lock screen, stealth admin route
│   │   └── firebase.js          # Sanitized Firebase initialization
│   ├── .env.example             # Complete frontend env template
│   └── vite.config.js           # Proxies /api to http://127.0.0.1:8000 in local dev
├── supabase/
│   └── schema.sql               # Postgres schema & strict RLS for public.hc_accounts
├── vercel.json                  # Vercel Services routing (/api/* -> backend, /* -> frontend)
└── README.md
```

---

## Complete Environment Variables Reference

Copy [backend/.env.example](backend/.env.example) to `backend/.env` and [frontend/.env.example](frontend/.env.example) to `frontend/.env` for local runs, or add them in **Vercel Dashboard → Project Settings → Environment Variables**.

> **Vercel Visibility Rule:** Vercel blocks `VITE_*` variables from using `Visibility: Secret`. Add all `VITE_*` frontend variables with **`Visibility: Config`** and all backend keys with **`Visibility: Secret`**.

### Backend Variables (`Visibility: Secret`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Recommended | Google AI Studio key for live `/api/chat` responses (falls back offline if unset) |
| `GEMINI_MODEL` | Optional | Override primary Gemini model (default: `gemini-3.5-flash-lite`) |
| `RESEND_API_KEY` | Yes (or SMTP) | Sends 6-digit verification OTP emails via Resend API |
| `RESEND_FROM` | Optional | Sender address for Resend (default: `HealthCatch AI <onboarding@resend.dev>`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Alternative | Standard SMTP transport used automatically when `RESEND_API_KEY` is blank |
| `OTP_SECRET` | Optional | Secret HMAC key signing 10-minute stateless OTP tokens across serverless workers |
| `SUPABASE_URL` | Required for Admin/14d | Supabase project URL (auto-set when connecting Supabase integration in Vercel) |
| `SUPABASE_SERVICE_ROLE_KEY` | Required for Admin/14d | Supabase service-role secret key (backend-only; never expose in frontend) |
| `FIREBASE_WEB_API_KEY` | Recommended | Firebase Web API key used by backend to verify bearer ID tokens (`VITE_FIREBASE_API_KEY` also read on Vercel) |
| `ADMIN_EMAILS` | Required for Admin | Comma-separated allowlist of admin emails allowed to unlock the Admin Console |
| `ADMIN_PASSKEY` | Required for Admin | Strong passphrase checked alongside `ADMIN_EMAILS` (5 failed attempts lock IP 15 min) |
| `ADMIN_SECRET` | Optional | Custom HMAC key signing 30-minute `X-Admin-Session` tokens |
| `CRON_SECRET` | Optional | Bearer secret guarding `GET /api/cron/purge-deleted-accounts` |
| `ALLOWED_ORIGINS` | Optional | Comma-separated origins for CORS when hosting frontend/backend separately |

### Frontend Variables (`Visibility: Config`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Leave empty | Leave unset on Vercel & Vite proxy so requests use same-origin `/api/*` |
| `VITE_FIREBASE_API_KEY` | Required for Auth | Firebase Web SDK API key (leave empty locally to run in Guest Demo only) |
| `VITE_FIREBASE_AUTH_DOMAIN` | Required for Auth | Bare Firebase domain (e.g. `your-project.firebaseapp.com`, no `https://` or quotes) |
| `VITE_FIREBASE_PROJECT_ID` | Required for Auth | Firebase Project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Optional | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Optional | Firebase sender ID |
| `VITE_FIREBASE_APP_ID` | Required for Auth | Firebase App ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Optional | Firebase Analytics ID |
| `VITE_ADMIN_PATH` | Recommended | Custom stealth URL path for the Admin Console (default: `/__hc-ops-vault`) |

---

## Cloud Setup Step-by-Step

### Step 1: Supabase Database Setup
1. In **Vercel Integrations**, connect **Supabase** to your project (or grab `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` from **Supabase Dashboard → Project Settings → API**).
2. Open **Supabase Dashboard → SQL Editor → New query**.
3. Copy everything from [supabase/schema.sql](supabase/schema.sql) and click **Run**.
4. Verify `public.hc_accounts` appears under **Table Editor** with RLS enabled (no public policies).

### Step 2: Firebase Authentication Setup (Fixes `auth/unauthorized-domain`)
1. In **Firebase Console → Build → Authentication → Sign-in method**:
   - Enable **Email/Password** **and** enable the **Email link (passwordless sign-in)** toggle inside Email/Password.
   - Enable **Google** provider and choose a project support email.
2. Go to **Authentication → Settings → Authorized domains**:
   - Add your exact production hostname (e.g. `healthcatch-ai.vercel.app`) and any custom domain.
   - Keep `localhost` (add `127.0.0.1` if testing via IP).
   - **Note on `auth/unauthorized-domain`:** Firebase rejects Google popups and email links on ephemeral Vercel preview hostnames (`*-git-*.vercel.app`) unless that exact preview domain is added. Always test auth on your authorized production domain.
3. Make sure none of your Vercel `VITE_FIREBASE_*` values contain extra quotes or trailing spaces (`VITE_FIREBASE_AUTH_DOMAIN` should be a bare hostname like `my-app.firebaseapp.com`).

### Step 3: Deploy on Vercel (Multi-Service Project)
1. Push this repository to GitHub/GitLab/Bitbucket and import it into Vercel (**Root Directory** = `.`).
2. Add all Backend (`Secret`) and Frontend (`Config`) variables listed above in **Project Settings → Environment Variables**.
3. Deploy and test:
   - Open `https://<your-app>.vercel.app/` (Vite frontend).
   - Open `https://<your-app>.vercel.app/api/health` and verify `"status": "healthy"`, `"api_key_configured": true`, `"otp_email_configured": true`, `"supabase_configured": true`, and `"admin_configured": true`.

---

## Local Installation & Running Guide

### Prerequisites
- **Node.js 20+** and `npm`
- **Python 3.11+** with `venv`
- Optional: **Vercel CLI** (`npm i -g vercel`) to test production routing locally

### Method A: Separate Local Terminals (Recommended for Dev)

1. **Install & start Backend:**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate      # Windows PowerShell: venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   cp .env.example .env          # Edit backend/.env with your keys
   uvicorn main:app --reload --port 8000
   ```

2. **Install & start Frontend (in a second terminal):**
   ```bash
   cd frontend
   npm install
   cp .env.example .env          # Edit frontend/.env with VITE_FIREBASE_* & VITE_ADMIN_PATH
   npm run dev
   ```

3. Visit `http://localhost:5173`. Vite automatically proxies `/api/*` to `http://127.0.0.1:8000`.

### Method B: Full Multi-Service Emulation with Vercel CLI
```bash
vercel link
vercel env pull
vercel dev
```

### Build & Lint Check
```bash
cd frontend && npm run lint && npm run build
```

---

## Operating Account Governance & Stealth Admin Console

- **Accessing the Admin Console:** No link appears anywhere in the UI. Navigate directly to `https://<your-domain><your-VITE_ADMIN_PATH>` (default: `/__hc-ops-vault`).
- **Unlocking:**
  1. Sign in with an account email included in `ADMIN_EMAILS`.
  2. Enter `ADMIN_PASSKEY`. Sessions automatically lock after 30 minutes and lock out brute-force attempts (5 failures / 15 minutes → `HTTP 429`).
- **Capabilities:** Search/filter/sort member accounts, export filtered records to CSV, inspect member details & audit logs, verify users, suspend/restore access, trigger 14-day cooldowns, sweep expired cooldowns, or purge data immediately.
- **14-Day Account Deletion Recovery:** Any signed-in member requesting deletion from **Settings → Account deletion** (confirming `DELETE`) enters a 14-day lock screen showing days left and a **Recover my account** button. After 14 days, the account is automatically scrubbed and marked `purged`.

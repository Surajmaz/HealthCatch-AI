# HealthCatch AI

Personal health tracking, clinical triage, and multimodal Gemini guidance built with React, Vite, and FastAPI, configured for Vercel Services multi-service deployment.

---

## Features

- **Overview & Vitals** — track daily hydration, steps, sleep recovery, mood, and medications with a live 7-day SVG activity chart and computed wellness score.
- **AI Health Chat** — multimodal chat backed by Gemini (`gemini-3.5-flash-lite` / `gemini-3-flash-preview` with fallback chain and built-in offline clinical advisory), supporting image and PDF attachments up to 4 MB.
- **Clinical Tools** — symptom urgency triage (`/api/symptom-triage`) with red-flag screening and BMR/TDEE/BMI/heart-rate zone calculator (`/api/health-metrics`).
- **Digital Health Passport** — portable biometric summary card with blood group, known allergies, deterministic emergency QR matrix, text export, and print layout.
- **Habit Coach & Challenges** — 4-7-8 breathing pacer, Web Audio ambient focus/sleep soundscapes, and goal-synced challenges.
- **Specialists, Live Telehealth & Medical Vault** — doctor directory, appointment scheduling/rescheduling, live browser WebRTC video/mic/screen-share consultation room with editable clinical notes, real file upload/preview/download in Medical Vault, health circle feed & comments, groups, careers, blood donors, Direct Messages, and marketplace cart.
- **Verified Auth & Guest Demo** — supports Firebase Email/Password with mandatory 6-digit email OTP verification (`/api/auth/send-otp`, `/api/auth/verify-otp`), Google sign-in with mandatory email-link verification, strict dashboard access gating for unverified members, and instant guest demo mode.

---

## Project Structure

```text
HealthCatch-AI/
├── backend/                     # Vercel Service: backend (FastAPI)
│   ├── main.py                  # FastAPI app (/api/health, /api/chat, /api/symptom-triage, /api/health-metrics, /api/auth/*-otp)
│   └── requirements.txt
├── frontend/                    # Vercel Service: frontend (Vite + React)
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── assets/hero-dark.webp
│   │   ├── assets/hero-light.webp
│   │   ├── components/
│   │   │   ├── DashboardApp.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── Modals.jsx
│   │   │   └── ui.jsx
│   │   ├── data/mockData.js
│   │   ├── utils/
│   │   │   ├── api.js
│   │   │   ├── qr.js
│   │   │   ├── storage.js
│   │   │   └── toast.js
│   │   ├── App.jsx
│   │   ├── firebase.js
│   │   └── index.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js           # Proxies /api to http://127.0.0.1:8000 when running Vite standalone
├── vercel.json                  # Vercel Services configuration (backend + frontend + public rewrites)
└── README.md
```

---

## Deploy on Vercel (Multi-Service Project)

`vercel.json` defines two Vercel Services under one project:
- `backend` (`root: "backend"`, `framework: "fastapi"`, `entrypoint: "main.py"`), exposed publicly on `/api/(.*)`
- `frontend` (`root: "frontend"`, `framework: "vite"`), exposed publicly on `/(.*)`

Because the React SPA runs in the browser and calls `/api/*` directly on the same origin, no internal service-to-service `bindings` are required.

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in the **Vercel Dashboard** (keep **Root Directory** as `.`).
3. Add Environment Variables in **Project Settings → Environment Variables**:
   - **Backend (`Type: Secret`)**
     - `GEMINI_API_KEY` — Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
     - `GEMINI_MODEL` — optional override (defaults to `gemini-3.5-flash-lite`)
     - `RESEND_API_KEY` (recommended) & optional `RESEND_FROM` — sends 6-digit email OTP codes on signup/sign-in verification
     - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — alternative SMTP email transport if not using Resend
     - `OTP_SECRET` — optional HMAC signing secret for stateless OTP verification across Vercel serverless instances
     - **Supabase & Stealth Admin (`Type: Secret`)**:
       - Connect **Supabase** via Vercel Integrations (`SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` are injected automatically) and run [supabase/schema.sql](supabase/schema.sql) once in the Supabase SQL Editor.
       - `ADMIN_EMAILS` — comma-separated list of authorized admin email addresses
       - `ADMIN_PASSKEY` — strong secret passkey required alongside authorized email to unlock the hidden Admin Console
       - `CRON_SECRET` — optional secret bearer token for `GET /api/cron/purge-deleted-accounts`
   - **Frontend (`Type: Config` — required by Vercel for `VITE_*` prefixes)**
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
     - `VITE_FIREBASE_MEASUREMENT_ID`
     - `VITE_ADMIN_PATH` — custom stealth URL path for the Admin Console (defaults to `/__hc-ops-vault`; never linked in the UI)
   - Leave `VITE_API_URL` unset so frontend API requests route to `/api/*` on the same Vercel domain.
4. Deploy and verify:
   - `<your-app>.vercel.app/` serves the Vite frontend.
   - `<your-app>.vercel.app/api/health` returns `{"status":"healthy","api_key_configured":true,"supabase_configured":true,"admin_configured":true,...}`.
5. If using Firebase Authentication (important to avoid `auth/unauthorized-domain`):
   - Add your exact production hostname (`<your-app>.vercel.app` and any custom domain) under **Firebase Console → Authentication → Settings → Authorized domains** (test on the production domain, not ephemeral `*-git-*.vercel.app` preview URLs unless added explicitly).
   - Enable **Email/Password** AND toggle **Email link (passwordless sign-in)** on under **Authentication → Sign-in method → Email/Password** so Google Sign-In verification links work.
   - Enable **Google** under **Authentication → Sign-in method**.

---

## Local Development

### Option A: Vercel CLI (`vercel dev`)
Runs both services together locally with the same rewrites as production:
```bash
vercel dev
```

### Option B: Standalone Backend + Frontend
1. **Backend:**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate   # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
   Create `backend/.env` with `GEMINI_API_KEY=...`, then run:
   ```bash
   uvicorn main:app --reload
   ```
2. **Frontend:**
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
   Visit `http://localhost:5173`. Vite proxies `/api/*` to `http://127.0.0.1:8000`.

# HealthCatch AI

Personal health tracking, clinical triage, and multimodal Gemini guidance built with React, Vite, FastAPI (local dev), and Vercel Serverless Functions (production).

---

## Features

- **Overview & Vitals** — track daily hydration, steps, sleep recovery, mood, and medications with a live 7-day SVG activity chart and computed wellness score.
- **AI Health Chat** — multimodal chat backed by Gemini (`gemini-3.5-flash-lite` / `gemini-3-flash-preview` with fallback chain and built-in offline clinical advisory), supporting image and PDF attachments up to 4 MB.
- **Clinical Tools** — symptom urgency triage (`/api/symptom-triage`) with red-flag screening and BMR/TDEE/BMI/heart-rate zone calculator (`/api/health-metrics`).
- **Digital Health Passport** — portable biometric summary card with blood group, known allergies, deterministic emergency QR matrix, text export, and print layout.
- **Habit Coach & Challenges** — 4-7-8 breathing pacer, Web Audio ambient focus/sleep soundscapes, and goal-synced challenges.
- **Specialists, Medical Vault & Community** — doctor directory, appointment scheduling, simulated telehealth preview room, local medical document vault, health circle feed, groups, careers, blood donors, and marketplace cart.
- **Firebase & Guest Demo** — supports Firebase Email/Password (with password reset), Google sign-in, and instant guest demo mode when Firebase is not configured.

---

## Project Structure

```text
HealthCatch-AI/
├── api/
│   ├── _lib/clinical.js         # Shared serverless clinical triage, Gemini models, and helpers
│   ├── chat.js                  # POST /api/chat (Vercel Serverless Function)
│   ├── emergency-hotlines.js    # GET  /api/emergency-hotlines
│   ├── health-metrics.js        # POST /api/health-metrics
│   ├── health.js                # GET  /api/health
│   └── symptom-triage.js        # POST /api/symptom-triage
├── backend/
│   ├── __init__.py
│   ├── main.py                  # Local FastAPI server with matching /api/* endpoints
│   └── requirements.txt
├── frontend/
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
│   └── vite.config.js           # Proxies /api to http://127.0.0.1:8000 in local dev
├── package.json                 # Root ESM config for Vercel Node.js /api serverless functions
├── vercel.json                  # Builds frontend/dist as static CDN + SPA fallback + /api/* functions
└── README.md
```

---

## Deploy on Vercel (Single Project)

This repository uses `vercel.json` (`"framework": null`, `"outputDirectory": "frontend/dist"`) with native Node.js serverless functions under `api/` so static frontend pages serve from Vercel's CDN and `/api/*` routes execute serverlessly on the same `*.vercel.app` origin.

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. In the **Vercel Dashboard**, import the repository:
   - Keep **Root Directory** as `.`.
   - Ensure **Framework Preset** is **Other** (not FastAPI).
3. Add Environment Variables in **Project Settings → Environment Variables**:
   - **Backend**
     - `GEMINI_API_KEY` — Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
     - `GEMINI_MODEL` — optional override (defaults to `gemini-3.5-flash-lite`)
   - **Frontend (optional — omit for guest demo mode)**
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
     - `VITE_FIREBASE_MEASUREMENT_ID`
   - Leave `VITE_API_URL` unset so all API calls route directly to `/api/*` on your Vercel domain.
4. Redeploy. Once live, verify:
   - `<your-app>.vercel.app/` loads the HealthCatch AI landing page.
   - `<your-app>.vercel.app/api/health` returns `{"status":"healthy","api_key_configured":true,...}`.
5. If using Firebase Authentication, add `<your-app>.vercel.app` under **Firebase Console → Authentication → Settings → Authorized domains**.

---

## Local Development

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Start the FastAPI server:
```bash
uvicorn main:app --reload
```

### 2. Frontend (Vite)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Visit `http://localhost:5173`. Vite proxies `/api/*` calls automatically to `http://127.0.0.1:8000` without needing `VITE_API_URL` set.

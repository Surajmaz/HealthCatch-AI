import os
import time
import base64
import asyncio
import mimetypes
from typing import Optional
from collections import defaultdict
from fastapi import FastAPI, UploadFile, File, Form, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
import requests

# ── Load environment variables securely ──────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)

# Load local .env files if present without overwriting non-empty platform env vars
_existing_key = os.getenv("GEMINI_API_KEY", "").strip()
load_dotenv(dotenv_path=os.path.join(BASE_DIR, ".env"), override=not bool(_existing_key))
load_dotenv(dotenv_path=os.path.join(ROOT_DIR, ".env"), override=False)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip().strip('"').strip("'")
GEMINI_MODEL_OVERRIDE = os.getenv("GEMINI_MODEL", "").strip().strip('"').strip("'")

DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]
ALLOWED_ORIGINS_RAW = os.getenv("ALLOWED_ORIGINS", "")
ALLOWED_ORIGINS = [origin.strip() for origin in ALLOWED_ORIGINS_RAW.split(",") if origin.strip()] or list(DEFAULT_ORIGINS)

for vercel_env_var in ("VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
    vercel_host = os.getenv(vercel_env_var, "").strip()
    if vercel_host:
        origin = vercel_host if vercel_host.startswith("http") else f"https://{vercel_host}"
        if origin not in ALLOWED_ORIGINS:
            ALLOWED_ORIGINS.append(origin)

MODELS_TO_TRY = [
    *([GEMINI_MODEL_OVERRIDE] if GEMINI_MODEL_OVERRIDE else []),
    "gemini-3.5-flash-lite",
    "gemini-3-flash-preview",
    "gemini-flash-lite-latest",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash",
]

SERVER_START_TIME = time.time()

# ── Initialize FastAPI App ───────────────────────────────────────────────
app = FastAPI(
    title="HealthCatch AI Clinical & Wellness API",
    description="Backend API powering HealthCatch AI chat, symptom triage, and metabolic calculators.",
    version="2.1.0",
)


# ── Security Middleware: Content Security & Transport Headers ───────────
@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


# ── In-Memory Rate Limiting (DoS / Spam Protection) ──────────────────────
RATE_LIMIT_WINDOW_SECONDS = 60
MAX_REQUESTS_PER_WINDOW = 60
client_requests = defaultdict(list)


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    if request.method == "POST" and request.url.path.startswith(("/chat", "/api", "/symptom-triage", "/health-metrics")):
        forwarded = request.headers.get("x-forwarded-for", "")
        client_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
        now = time.time()

        if len(client_requests) > 2000:
            client_requests.clear()

        timestamps = client_requests[client_ip]
        client_requests[client_ip] = [ts for ts in timestamps if now - ts < RATE_LIMIT_WINDOW_SECONDS]
        if len(client_requests[client_ip]) >= MAX_REQUESTS_PER_WINDOW:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"error": "Rate limit exceeded. Please wait a minute before trying again."}
            )
        client_requests[client_ip].append(now)

    return await call_next(request)


# ── CORS Configuration ──────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

# ── Safety & Emergency Red Flag Keywords ─────────────────────────────────
CRITICAL_EMERGENCY_KEYWORDS = [
    "suicide", "kill myself", "want to die", "end my life", "self harm", "self-harm",
    "severe chest pain", "chest pain", "can't breathe", "cannot breathe", "shortness of breath",
    "coughing blood", "stroke", "facial drooping", "paralysis", "anaphylaxis", "choking", "unconscious"
]

CRISIS_HOTLINES_GLOBAL = {
    "US": [
        {"name": "Emergency Medical Services", "number": "911"},
        {"name": "Suicide & Crisis Lifeline", "number": "988 (Call or Text)"},
        {"name": "Crisis Text Line", "number": "Text HOME to 741741"}
    ],
    "India": [
        {"name": "National Emergency Services", "number": "112"},
        {"name": "Ambulance Services", "number": "108 / 102"},
        {"name": "Tele-MANAS Mental Health Helpline", "number": "14416 (Toll-Free 24/7)"},
        {"name": "KIRAN Mental Health Line", "number": "1800-599-0019"}
    ],
    "UK": [
        {"name": "Emergency Services", "number": "999"},
        {"name": "NHS Urgent Health Advice", "number": "111"},
        {"name": "Samaritans Helpline", "number": "116 123"}
    ],
    "Canada": [
        {"name": "Emergency Services", "number": "911"},
        {"name": "Suicide Crisis Helpline", "number": "988 (Call or Text)"}
    ],
    "Australia": [
        {"name": "Emergency Services", "number": "000"},
        {"name": "Lifeline Australia", "number": "13 11 14"}
    ],
    "International": [
        {"name": "Befrienders Worldwide", "url": "https://www.befrienders.org"},
        {"name": "Find A Helpline (Global)", "url": "https://findahelpline.com"}
    ]
}


# ── Built-in Clinical Advisory Fallback ──────────────────────────────────
def generate_offline_fallback_response(message: str, mode: str = "general") -> str:
    """Generates clinically grounded guidance when Gemini keys are unconfigured or unreachable."""
    msg_lower = message.lower()

    for red_flag in CRITICAL_EMERGENCY_KEYWORDS:
        if red_flag in msg_lower:
            return (
                "URGENT SAFETY ALERT: If you or someone nearby is in acute danger, experiencing severe physical symptoms, "
                "or having thoughts of self-harm, please seek emergency care right away:\n\n"
                "- United States / Canada: Call or text 988 (Crisis Lifeline) or call 911\n"
                "- India: Call 112 (Emergency) or 14416 (Tele-MANAS 24/7 Toll-Free)\n"
                "- United Kingdom: Call 999 (Emergency) or 111 (NHS)\n"
                "- Australia: Call 000 or 13 11 14 (Lifeline)\n\n"
                "Professional responders and counselors are available 24/7."
            )

    if mode == "mental_health" or any(k in msg_lower for k in ["anxiety", "anxious", "panic", "stress", "overwhelmed", "scared"]):
        return (
            "That sounds heavy to carry right now. Try pacing your breath for a minute to steady your nervous system:\n\n"
            "4-7-8 Breathing Exercise\n"
            "1. Inhale quietly through your nose for 4 seconds.\n"
            "2. Hold gently for 7 seconds.\n"
            "3. Exhale slowly through your mouth for 8 seconds.\n"
            "4. Repeat for 3 to 4 cycles.\n\n"
            "If you want to talk through what brought this on today, share as much or as little as feels comfortable."
        )

    if mode == "symptoms" or any(k in msg_lower for k in ["headache", "fever", "cold", "flu", "cough", "throat", "pain"]):
        return (
            "Thank you for noting these symptoms. Helpful first steps while you monitor how things progress:\n\n"
            "- Hydration: Sip water, broth, or electrolyte solutions regularly.\n"
            "- Rest: Prioritize uninterrupted sleep and avoid strenuous exertion.\n"
            "- Tracking: Note your temperature and whether symptoms ease or worsen over 48 hours.\n\n"
            "Clinical notice: Use over-the-counter medications only per label directions or a clinician's advice. "
            "Seek prompt medical care if a fever rises above 39°C (102°F), lasts more than 3 days, or brings neck stiffness, confusion, or shortness of breath."
        )

    if mode == "nutrition" or any(k in msg_lower for k in ["diet", "food", "nutrition", "protein", "weight", "calories", "meal"]):
        return (
            "Steady nutrition supports daily energy, recovery, and metabolic balance:\n\n"
            "- Plate balance: Fill half your plate with non-starchy vegetables, one quarter with lean protein, and one quarter with whole-food complex carbohydrates.\n"
            "- Daily hydration: Target roughly 30 to 35 ml of fluids per kg of body weight.\n"
            "- Protein baseline: Roughly 1.2 to 1.6 g per kg of body weight supports recovery for active adults.\n\n"
            "Share your specific goal or dietary restrictions to narrow this down further."
        )

    return (
        f"Received your note: \"{message[:100]}\".\n\n"
        "You can switch between General, Symptoms, Counselor, and Nutrition modes above, or attach a lab report or prescription image for review. "
        "Note: Live Gemini model responses require GEMINI_API_KEY to be configured on the server; built-in guidance is active."
    )


# ── Health & Diagnostics Endpoints ───────────────────────────────────────
@app.get("/")
@app.get("/api")
@app.get("/api/health")
@app.get("/health")
async def health_check():
    """Returns real-time service health, environment mode, and AI configuration readiness."""
    uptime_seconds = int(time.time() - SERVER_START_TIME)
    return {
        "status": "healthy",
        "service": "HealthCatch AI API",
        "version": "2.1.0",
        "environment": "vercel" if os.getenv("VERCEL") else "local",
        "uptime_seconds": uptime_seconds,
        "api_key_configured": bool(GEMINI_API_KEY),
        "primary_model": MODELS_TO_TRY[0] if GEMINI_API_KEY else "offline-clinical-advisor",
        "models_available": [*MODELS_TO_TRY, "offline-clinical-advisor"],
        "rate_limiter_active": True,
        "timestamp": time.time(),
    }


@app.get("/api/emergency-hotlines")
@app.get("/emergency-hotlines")
async def get_emergency_hotlines():
    """Provides regional crisis lines and emergency contact numbers."""
    return {"countries": CRISIS_HOTLINES_GLOBAL}


# ── Symptom Triage Assessment Endpoint ───────────────────────────────────
@app.post("/api/symptom-triage")
@app.post("/symptom-triage")
async def triage_symptoms(
    symptom_description: str = Form(...),
    duration_days: int = Form(1),
    severity_1_to_10: int = Form(5),
    has_fever: bool = Form(False),
    has_chest_pain: bool = Form(False),
    has_shortness_of_breath: bool = Form(False),
):
    """Calculates clinical urgency tier based on symptom inputs and red-flag screening."""
    clean_desc = symptom_description.strip()
    if not clean_desc:
        raise HTTPException(status_code=400, detail="Please enter a symptom description.")

    symptom_lower = clean_desc.lower()
    duration_days = max(0, duration_days)
    severity_1_to_10 = max(1, min(10, severity_1_to_10))

    if (
        has_chest_pain
        or has_shortness_of_breath
        or any(rf in symptom_lower for rf in CRITICAL_EMERGENCY_KEYWORDS)
    ):
        return {
            "tier": "EMERGENCY",
            "urgency": "Immediate Emergency Care (Call 911 / 112 / 999)",
            "risk_score": 10,
            "recommendation": "Do not wait. Have someone take you to the nearest emergency department or call emergency services immediately.",
            "home_care_suitable": False,
        }

    if severity_1_to_10 >= 7 or (has_fever and duration_days >= 3):
        return {
            "tier": "URGENT_CARE",
            "urgency": "Urgent Medical Evaluation Recommended (Within 12-24 hours)",
            "risk_score": 7,
            "recommendation": "Schedule an urgent consultation with a clinic or telehealth clinician for a full evaluation.",
            "home_care_suitable": False,
        }

    if duration_days >= 5 or severity_1_to_10 >= 5:
        return {
            "tier": "PRIMARY_CARE",
            "urgency": "Standard Outpatient Appointment Recommended",
            "risk_score": 4,
            "recommendation": "Book a routine appointment with your general physician to review persistent symptoms.",
            "home_care_suitable": True,
        }

    return {
        "tier": "HOME_OBSERVATION",
        "urgency": "Mild / Home Care & Observation",
        "risk_score": 2,
        "recommendation": "Maintain hydration, rest, and symptom tracking. Seek medical care if symptoms worsen or persist beyond 72 hours.",
        "home_care_suitable": True,
    }


# ── Health Metrics Calculator Endpoint ───────────────────────────────────
@app.post("/api/health-metrics")
@app.post("/health-metrics")
async def calculate_health_metrics(
    weight_kg: float = Form(...),
    height_cm: float = Form(...),
    age: int = Form(...),
    gender: str = Form("unspecified"),
    activity_level: str = Form("moderate"),
):
    """Computes BMI, BMR, TDEE, optimal hydration, and target heart rate zones."""
    if not (10 <= weight_kg <= 400):
        raise HTTPException(status_code=400, detail="Weight must be between 10 and 400 kg.")
    if not (40 <= height_cm <= 260):
        raise HTTPException(status_code=400, detail="Height must be between 40 and 260 cm.")
    if not (1 <= age <= 115):
        raise HTTPException(status_code=400, detail="Age must be between 1 and 115 years.")

    height_m = height_cm / 100.0
    bmi = round(weight_kg / (height_m * height_m), 1)
    if bmi < 18.5:
        bmi_category = "Underweight"
    elif bmi < 25.0:
        bmi_category = "Normal (Healthy Weight)"
    elif bmi < 30.0:
        bmi_category = "Overweight"
    else:
        bmi_category = "Obesity Range"

    gender_norm = gender.strip().lower()
    if gender_norm == "male":
        bmr = round(10 * weight_kg + 6.25 * height_cm - 5 * age + 5)
    elif gender_norm == "female":
        bmr = round(10 * weight_kg + 6.25 * height_cm - 5 * age - 161)
    else:
        bmr = round(10 * weight_kg + 6.25 * height_cm - 5 * age - 78)

    multipliers = {
        "sedentary": 1.2,
        "light": 1.375,
        "moderate": 1.55,
        "active": 1.725,
        "very_active": 1.9,
    }
    multiplier = multipliers.get(activity_level.strip().lower(), 1.55)
    tdee = round(bmr * multiplier)

    max_hr = max(100, 220 - age)
    fat_burn_hr = f"{int(max_hr * 0.50)} - {int(max_hr * 0.70)} bpm"
    aerobic_hr = f"{int(max_hr * 0.70)} - {int(max_hr * 0.85)} bpm"
    water_liters = round((weight_kg * 0.035), 1)

    return {
        "bmi": bmi,
        "bmi_category": bmi_category,
        "bmr_calories": bmr,
        "tdee_calories": tdee,
        "daily_water_liters": water_liters,
        "max_heart_rate": max_hr,
        "fat_burn_zone": fat_burn_hr,
        "aerobic_zone": aerobic_hr,
    }


# ── Multimodal AI Chat Endpoint ──────────────────────────────────────────
def _resolve_mime_type(file: UploadFile) -> str:
    raw_mime = (file.content_type or "").lower().strip()
    if raw_mime == "image/jpg":
        return "image/jpeg"
    if raw_mime and raw_mime != "application/octet-stream":
        return raw_mime
    guessed, _ = mimetypes.guess_type(file.filename or "")
    return guessed or "image/jpeg"


@app.post("/api/chat")
@app.post("/chat")
async def chat_with_agent(
    message: str = Form(""),
    mode: str = Form("general"),
    file: Optional[UploadFile] = File(None),
):
    """
    Multimodal health chat endpoint powered by Gemini models with built-in clinical fallback.
    Supports general guidance, symptom context, mental health support, and nutrition coaching.
    """
    clean_message = message.strip()[:8000] if message else ""

    for red_flag in CRITICAL_EMERGENCY_KEYWORDS:
        if red_flag in clean_message.lower():
            return {
                "reply": (
                    "URGENT CRISIS ADVISORY: If you or someone around you is in life-threatening distress, "
                    "having thoughts of self-harm, or experiencing a severe medical emergency, please contact emergency services now:\n\n"
                    "- US / Canada: Call or text 988 or call 911\n"
                    "- India: Call 112 (Emergency) or 14416 (Tele-MANAS 24/7)\n"
                    "- UK: Call 999 or 111 (NHS)\n"
                    "- Australia: Call 000 or 13 11 14\n\n"
                    "HealthCatch AI cannot substitute for emergency response teams. Help is available right now."
                ),
                "model": "safety-triage",
                "source": "safety-triage",
            }

    if not GEMINI_API_KEY:
        fallback_reply = generate_offline_fallback_response(clean_message, mode=mode)
        return {
            "reply": fallback_reply,
            "model": "offline-clinical-advisor",
            "source": "fallback",
            "notice": "Gemini API key not configured; built-in clinical guidance is active.",
        }

    try:
        system_prompts = {
            "mental_health": (
                "You are an empathetic, clinically grounded mental wellness assistant for HealthCatch AI. "
                "Acknowledge the user's experience calmly, offer practical cognitive-behavioral or breathing techniques, "
                "and remind them clearly that you are an AI assistant, not a licensed therapist. Keep formatting clean plain text without excessive markdown."
            ),
            "symptoms": (
                "You are a clinical triage information assistant for HealthCatch AI. "
                "Explain medical terms plainly, outline common possibilities without diagnosing, suggest specific questions to ask a doctor, "
                "and clearly note red-flag signs that warrant urgent evaluation."
            ),
            "nutrition": (
                "You are a preventive nutrition coach for HealthCatch AI. "
                "Provide practical, whole-food dietary guidance, hydration targets, and balanced habits. "
                "Avoid extreme diets or unproven supplements."
            ),
            "general": (
                "You are a knowledgeable, calm health assistant for HealthCatch AI. "
                "Keep responses clear, structured, and concise. When reviewing an attached lab report or prescription, "
                "explain terms in plain language and advise confirming changes with the prescribing clinician."
            ),
        }

        system_instruction = system_prompts.get(mode, system_prompts["general"])
        parts = [{"text": clean_message if clean_message else "Please review and explain the attached medical file."}]

        if file and hasattr(file, "filename") and file.filename:
            allowed_mimes = {"image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"}
            mime_type = _resolve_mime_type(file)
            if mime_type not in allowed_mimes:
                return {
                    "reply": "Unsupported file format. Please upload a JPG, PNG, WebP, GIF image, or PDF document.",
                    "model": "validation",
                    "source": "validation",
                }

            file_bytes = await file.read()
            max_bytes = 4 * 1024 * 1024  # Safe under Vercel serverless 4.5 MB payload limit
            if len(file_bytes) > max_bytes:
                return {
                    "reply": "Uploaded file exceeds the 4 MB serverless upload limit. Please attach a smaller image or PDF.",
                    "model": "validation",
                    "source": "validation",
                }

            base64_data = base64.b64encode(file_bytes).decode("utf-8")
            parts.append({"inline_data": {"mime_type": mime_type, "data": base64_data}})

        payload = {
            "system_instruction": {"parts": [{"text": system_instruction}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {
                "temperature": 0.6,
                "topP": 0.95,
                "maxOutputTokens": 1024,
            },
        }

        headers = {"Content-Type": "application/json"}
        last_error = None

        for model_id in MODELS_TO_TRY:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent"
            try:
                response = await asyncio.to_thread(
                    requests.post,
                    url,
                    headers=headers,
                    params={"key": GEMINI_API_KEY},
                    json=payload,
                    timeout=8,
                )
                response_json = response.json()
            except requests.exceptions.Timeout:
                last_error = "timeout"
                continue
            except Exception as req_err:
                last_error = str(req_err)
                continue

            candidates = response_json.get("candidates")
            if candidates:
                try:
                    reply_parts = candidates[0]["content"]["parts"]
                    reply = "".join(p.get("text", "") for p in reply_parts if isinstance(p, dict)).strip()
                    if reply:
                        return {"reply": reply, "model": model_id, "source": "gemini"}
                except (KeyError, IndexError, TypeError):
                    finish_reason = candidates[0].get("finishReason", "unknown")
                    last_error = f"finishReason: {finish_reason}"
                    continue
            else:
                err_obj = response_json.get("error", response_json)
                last_error = err_obj.get("message") if isinstance(err_obj, dict) else str(err_obj)
                continue

        offline_reply = generate_offline_fallback_response(clean_message, mode=mode)
        return {
            "reply": offline_reply,
            "model": "offline-clinical-advisor",
            "source": "fallback",
            "notice": "Gemini API unavailable; built-in clinical guidance served.",
            "error_detail": str(last_error) if last_error else None,
        }

    except Exception as exc:
        fallback_reply = generate_offline_fallback_response(clean_message, mode=mode)
        return {
            "reply": fallback_reply,
            "model": "offline-clinical-advisor",
            "source": "fallback",
            "notice": "Temporary server issue; built-in clinical guidance served.",
            "error_detail": str(exc),
        }

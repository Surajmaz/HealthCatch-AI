// Same-origin /api routing works on Vercel serverless and Vite local dev proxy.
// Only set VITE_API_URL when hosting the FastAPI backend on a separate external origin.
export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function apiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export async function fetchApiHealth() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(apiUrl('/api/health'), { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return null;
  }
}

export function computeMetricsFallback({ weight, height, age, gender, activity }) {
  const hm = height / 100;
  const bmi = Math.round((weight / (hm * hm)) * 10) / 10;
  let bmi_category = 'Normal (Healthy Weight)';
  if (bmi < 18.5) bmi_category = 'Underweight';
  else if (bmi >= 30) bmi_category = 'Obesity Range';
  else if (bmi >= 25) bmi_category = 'Overweight';

  const g = (gender || 'unspecified').toLowerCase();
  const offset = g === 'male' ? 5 : g === 'female' ? -161 : -78;
  const bmr = Math.round(10 * weight + 6.25 * height - 5 * age + offset);

  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };
  const tdee = Math.round(bmr * (multipliers[activity] || 1.55));
  const maxHr = Math.max(100, 220 - age);

  return {
    bmi,
    bmi_category,
    bmr_calories: bmr,
    tdee_calories: tdee,
    daily_water_liters: Math.round(weight * 0.035 * 10) / 10,
    max_heart_rate: maxHr,
    fat_burn_zone: `${Math.round(maxHr * 0.5)} - ${Math.round(maxHr * 0.7)} bpm`,
    aerobic_zone: `${Math.round(maxHr * 0.7)} - ${Math.round(maxHr * 0.85)} bpm`,
  };
}

const EMERGENCY_TERMS = [
  'suicide', 'kill myself', 'want to die', 'end my life', 'self harm', 'self-harm',
  'severe chest pain', 'chest pain', "can't breathe", 'cannot breathe', 'shortness of breath',
  'coughing blood', 'stroke', 'facial drooping', 'paralysis', 'anaphylaxis', 'choking', 'unconscious',
];

export function computeTriageFallback({ description, days, severity, hasFever, hasChestPain, hasShortnessOfBreath }) {
  const lower = (description || '').toLowerCase();
  if (hasChestPain || hasShortnessOfBreath || EMERGENCY_TERMS.some((term) => lower.includes(term))) {
    return {
      tier: 'EMERGENCY',
      urgency: 'Immediate emergency care (Call 911 / 112 / 999)',
      risk_score: 10,
      recommendation: 'Do not wait. Have someone take you to the nearest emergency department or call emergency services now.',
      home_care_suitable: false,
    };
  }
  if (severity >= 7 || (hasFever && days >= 3)) {
    return {
      tier: 'URGENT_CARE',
      urgency: 'Urgent medical evaluation within 12 to 24 hours',
      risk_score: 7,
      recommendation: 'Schedule an urgent clinic or telehealth evaluation with a licensed clinician.',
      home_care_suitable: false,
    };
  }
  if (days >= 5 || severity >= 5) {
    return {
      tier: 'PRIMARY_CARE',
      urgency: 'Standard outpatient appointment recommended',
      risk_score: 4,
      recommendation: 'Book a routine appointment with your primary care physician to review persistent symptoms.',
      home_care_suitable: true,
    };
  }
  return {
    tier: 'HOME_OBSERVATION',
    urgency: 'Mild symptoms — home rest and observation',
    risk_score: 2,
    recommendation: 'Maintain hydration, rest, and symptom notes. Consult a clinician if symptoms worsen or persist beyond 72 hours.',
    home_care_suitable: true,
  };
}

import { CRITICAL_EMERGENCY_KEYWORDS, jsonResponse, parseBodyFields } from './_lib/clinical.js';

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  return String(val || '').toLowerCase() === 'true';
}

export async function POST(request) {
  try {
    const { fields } = await parseBodyFields(request);
    const cleanDesc = String(fields.symptom_description || '').trim();
    if (!cleanDesc) {
      return jsonResponse({ detail: 'Please enter a symptom description.' }, 400);
    }

    const lower = cleanDesc.toLowerCase();
    const durationDays = Math.max(0, Number(fields.duration_days ?? 1) || 0);
    const severity = Math.max(1, Math.min(10, Number(fields.severity_1_to_10 ?? 5) || 5));
    const hasFever = parseBool(fields.has_fever);
    const hasChestPain = parseBool(fields.has_chest_pain);
    const hasShortnessOfBreath = parseBool(fields.has_shortness_of_breath);

    if (
      hasChestPain ||
      hasShortnessOfBreath ||
      CRITICAL_EMERGENCY_KEYWORDS.some((rf) => lower.includes(rf))
    ) {
      return jsonResponse({
        tier: 'EMERGENCY',
        urgency: 'Immediate Emergency Care (Call 911 / 112 / 999)',
        risk_score: 10,
        recommendation:
          'Do not wait. Have someone take you to the nearest emergency department or call emergency services immediately.',
        home_care_suitable: false,
      });
    }

    if (severity >= 7 || (hasFever && durationDays >= 3)) {
      return jsonResponse({
        tier: 'URGENT_CARE',
        urgency: 'Urgent Medical Evaluation Recommended (Within 12-24 hours)',
        risk_score: 7,
        recommendation: 'Schedule an urgent consultation with a clinic or telehealth clinician for a full evaluation.',
        home_care_suitable: false,
      });
    }

    if (durationDays >= 5 || severity >= 5) {
      return jsonResponse({
        tier: 'PRIMARY_CARE',
        urgency: 'Standard Outpatient Appointment Recommended',
        risk_score: 4,
        recommendation: 'Book a routine appointment with your general physician to review persistent symptoms.',
        home_care_suitable: true,
      });
    }

    return jsonResponse({
      tier: 'HOME_OBSERVATION',
      urgency: 'Mild / Home Care & Observation',
      risk_score: 2,
      recommendation:
        'Maintain hydration, rest, and symptom tracking. Seek medical care if symptoms worsen or persist beyond 72 hours.',
      home_care_suitable: true,
    });
  } catch (err) {
    return jsonResponse({ detail: err.message || 'Invalid triage request' }, 400);
  }
}

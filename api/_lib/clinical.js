export const SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: SECURITY_HEADERS,
  });
}

export function cleanEnvValue(name) {
  const raw = process.env[name] || '';
  return raw.trim().replace(/^["']|["']$/g, '');
}

export function getModelsToTry() {
  const override = cleanEnvValue('GEMINI_MODEL');
  const defaults = [
    'gemini-3.5-flash-lite',
    'gemini-3-flash-preview',
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash',
    'gemini-flash-latest',
    'gemini-2.5-flash',
  ];
  return override ? [override, ...defaults.filter((m) => m !== override)] : defaults;
}

export async function parseBodyFields(request) {
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('application/json')) {
    const data = await request.json();
    return { fields: data || {}, file: null };
  }
  const form = await request.formData();
  const fields = {};
  let file = null;
  for (const [key, val] of form.entries()) {
    if (key === 'file' && val && typeof val === 'object' && typeof val.arrayBuffer === 'function' && val.name) {
      file = val;
    } else {
      fields[key] = typeof val === 'string' ? val : String(val);
    }
  }
  return { fields, file };
}

export const CRITICAL_EMERGENCY_KEYWORDS = [
  'suicide',
  'kill myself',
  'want to die',
  'end my life',
  'self harm',
  'self-harm',
  'severe chest pain',
  'chest pain',
  "can't breathe",
  'cannot breathe',
  'shortness of breath',
  'coughing blood',
  'stroke',
  'facial drooping',
  'paralysis',
  'anaphylaxis',
  'choking',
  'unconscious',
];

export const CRISIS_HOTLINES_GLOBAL = {
  US: [
    { name: 'Emergency Medical Services', number: '911' },
    { name: 'Suicide & Crisis Lifeline', number: '988 (Call or Text)' },
    { name: 'Crisis Text Line', number: 'Text HOME to 741741' },
  ],
  India: [
    { name: 'National Emergency Services', number: '112' },
    { name: 'Ambulance Services', number: '108 / 102' },
    { name: 'Tele-MANAS Mental Health Helpline', number: '14416 (Toll-Free 24/7)' },
    { name: 'KIRAN Mental Health Line', number: '1800-599-0019' },
  ],
  UK: [
    { name: 'Emergency Services', number: '999' },
    { name: 'NHS Urgent Health Advice', number: '111' },
    { name: 'Samaritans Helpline', number: '116 123' },
  ],
  Canada: [
    { name: 'Emergency Services', number: '911' },
    { name: 'Suicide Crisis Helpline', number: '988 (Call or Text)' },
  ],
  Australia: [
    { name: 'Emergency Services', number: '000' },
    { name: 'Lifeline Australia', number: '13 11 14' },
  ],
  International: [
    { name: 'Befrienders Worldwide', url: 'https://www.befrienders.org' },
    { name: 'Find A Helpline (Global)', url: 'https://findahelpline.com' },
  ],
};

export function generateOfflineFallbackResponse(message, mode = 'general') {
  const lower = (message || '').toLowerCase();

  if (CRITICAL_EMERGENCY_KEYWORDS.some((flag) => lower.includes(flag))) {
    return (
      'URGENT SAFETY ALERT: If you or someone nearby is in acute danger, experiencing severe physical symptoms, ' +
      'or having thoughts of self-harm, please seek emergency care right away:\n\n' +
      '- United States / Canada: Call or text 988 (Crisis Lifeline) or call 911\n' +
      '- India: Call 112 (Emergency) or 14416 (Tele-MANAS 24/7 Toll-Free)\n' +
      '- United Kingdom: Call 999 (Emergency) or 111 (NHS)\n' +
      '- Australia: Call 000 or 13 11 14 (Lifeline)\n\n' +
      'Professional responders and counselors are available 24/7.'
    );
  }

  if (mode === 'mental_health' || ['anxiety', 'anxious', 'panic', 'stress', 'overwhelmed', 'scared'].some((k) => lower.includes(k))) {
    return (
      'That sounds heavy to carry right now. Try pacing your breath for a minute to steady your nervous system:\n\n' +
      '4-7-8 Breathing Exercise\n' +
      '1. Inhale quietly through your nose for 4 seconds.\n' +
      '2. Hold gently for 7 seconds.\n' +
      '3. Exhale slowly through your mouth for 8 seconds.\n' +
      '4. Repeat for 3 to 4 cycles.\n\n' +
      'If you want to talk through what brought this on today, share as much or as little as feels comfortable.'
    );
  }

  if (mode === 'symptoms' || ['headache', 'fever', 'cold', 'flu', 'cough', 'throat', 'pain'].some((k) => lower.includes(k))) {
    return (
      'Thank you for noting these symptoms. Helpful first steps while you monitor how things progress:\n\n' +
      '- Hydration: Sip water, broth, or electrolyte solutions regularly.\n' +
      '- Rest: Prioritize uninterrupted sleep and avoid strenuous exertion.\n' +
      '- Tracking: Note your temperature and whether symptoms ease or worsen over 48 hours.\n\n' +
      'Clinical notice: Use over-the-counter medications only per label directions or a clinician advice. ' +
      'Seek prompt medical care if a fever rises above 39°C (102°F), lasts more than 3 days, or brings neck stiffness, confusion, or shortness of breath.'
    );
  }

  if (mode === 'nutrition' || ['diet', 'food', 'nutrition', 'protein', 'weight', 'calories', 'meal'].some((k) => lower.includes(k))) {
    return (
      'Steady nutrition supports daily energy, recovery, and metabolic balance:\n\n' +
      '- Plate balance: Fill half your plate with non-starchy vegetables, one quarter with lean protein, and one quarter with whole-food complex carbohydrates.\n' +
      '- Daily hydration: Target roughly 30 to 35 ml of fluids per kg of body weight.\n' +
      '- Protein baseline: Roughly 1.2 to 1.6 g per kg of body weight supports recovery for active adults.\n\n' +
      'Share your specific goal or dietary restrictions to narrow this down further.'
    );
  }

  return (
    `Received your note: "${(message || '').slice(0, 100)}".\n\n` +
    'You can switch between General, Symptoms, Counselor, and Nutrition modes above, or attach a lab report or prescription image for review. ' +
    'Note: Live Gemini model responses require GEMINI_API_KEY to be configured on the server; built-in guidance is active.'
  );
}

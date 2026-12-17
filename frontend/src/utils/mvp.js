import { downloadTextFile } from './storage';

// ── Lab Markers, Reference Ranges & Initial Sample Trends ────────────────
export const LAB_MARKERS = [
  {
    id: 'glucose_fasting',
    label: 'Fasting Glucose',
    unit: 'mg/dL',
    min: 70,
    max: 99,
    note: 'Standard adult fasting plasma glucose reference interval. Elevated values may warrant HbA1c review.',
  },
  {
    id: 'hba1c',
    label: 'HbA1c',
    unit: '%',
    min: 4.0,
    max: 5.6,
    note: 'Reflects average blood sugar over ~2–3 months. 5.7–6.4% is typically classified as prediabetes range.',
  },
  {
    id: 'total_cholesterol',
    label: 'Total Cholesterol',
    unit: 'mg/dL',
    min: 120,
    max: 199,
    note: 'Interpret together with LDL, HDL, triglycerides, and overall cardiovascular risk with your clinician.',
  },
  {
    id: 'ldl',
    label: 'LDL Cholesterol',
    unit: 'mg/dL',
    min: 50,
    max: 99,
    note: 'Optimal target varies based on personal cardiovascular history and physician guidance.',
  },
  {
    id: 'hdl',
    label: 'HDL Cholesterol',
    unit: 'mg/dL',
    min: 40,
    max: 90,
    note: 'Higher HDL is generally associated with protective lipid balance.',
  },
  {
    id: 'tsh',
    label: 'TSH (Thyroid)',
    unit: 'mIU/L',
    min: 0.4,
    max: 4.0,
    note: 'Pituitary marker for thyroid regulation. Interpret with Free T3/T4 if outside range.',
  },
  {
    id: 'hemoglobin',
    label: 'Hemoglobin',
    unit: 'g/dL',
    min: 12.0,
    max: 17.5,
    note: 'Typical adult range spans ~12.0–15.5 (female) and ~13.5–17.5 (male); lab cutoffs vary.',
  },
  {
    id: 'wbc',
    label: 'WBC Count',
    unit: '10^3/µL',
    min: 4.5,
    max: 11.0,
    note: 'White blood cell count can shift transiently with infection, stress, or medications.',
  },
  {
    id: 'vitamin_d',
    label: 'Vitamin D (25-OH)',
    unit: 'ng/mL',
    min: 30,
    max: 100,
    note: 'Sufficiency is commonly referenced at 30 ng/mL or above; confirm dosing with your doctor.',
  },
];

export const LAB_MARKER_MAP = Object.fromEntries(LAB_MARKERS.map((m) => [m.id, m]));

export const INITIAL_LAB_READINGS = [
  { id: 'lr-1', marker: 'glucose_fasting', value: 94, date: '2026-06-15', source: 'sample' },
  { id: 'lr-2', marker: 'glucose_fasting', value: 103, date: '2026-08-20', source: 'sample' },
  { id: 'lr-3', marker: 'glucose_fasting', value: 96, date: '2026-10-14', source: 'sample' },
  { id: 'lr-4', marker: 'hba1c', value: 5.4, date: '2026-06-15', source: 'sample' },
  { id: 'lr-5', marker: 'hba1c', value: 5.5, date: '2026-10-14', source: 'sample' },
  { id: 'lr-6', marker: 'ldl', value: 114, date: '2026-06-15', source: 'sample' },
  { id: 'lr-7', marker: 'ldl', value: 98, date: '2026-10-14', source: 'sample' },
  { id: 'lr-8', marker: 'tsh', value: 2.1, date: '2026-10-14', source: 'sample' },
  { id: 'lr-9', marker: 'hemoglobin', value: 14.2, date: '2026-10-14', source: 'sample' },
  { id: 'lr-10', marker: 'vitamin_d', value: 24, date: '2026-10-14', source: 'sample' },
];

export function evaluateLabReading(markerId, value) {
  const def = LAB_MARKER_MAP[markerId];
  const num = Number(value);
  if (!def || Number.isNaN(num)) {
    return { flag: 'normal', label: 'Unknown', color: 'var(--text-muted)' };
  }
  if (num < def.min) {
    return { flag: 'low', label: 'Below range', color: 'var(--warning)' };
  }
  if (num > def.max) {
    return { flag: 'high', label: 'Above range', color: 'var(--negative)' };
  }
  return { flag: 'normal', label: 'In range', color: 'var(--positive)' };
}

// ── Vaccinations & Age/Risk Preventive Screenings ────────────────────────
export const INITIAL_VACCINATIONS = [
  { id: 'vax-1', vaccine: 'Seasonal Influenza (Flu)', dose: 'Annual 2026', date: '2026-09-18', nextDue: '2027-09-18', provider: 'Metro Care Clinic', status: 'completed' },
  { id: 'vax-2', vaccine: 'Tdap (Tetanus/Diphtheria/Pertussis)', dose: 'Booster', date: '2021-05-10', nextDue: '2031-05-10', provider: 'City Health Hospital', status: 'completed' },
  { id: 'vax-3', vaccine: 'Hepatitis B', dose: 'Dose 3 of 3', date: '2018-03-14', nextDue: '', provider: 'Primary Clinic', status: 'completed' },
  { id: 'vax-4', vaccine: 'COVID-19 Seasonal Booster', dose: 'Updated Dose', date: '', nextDue: '2026-12-28', provider: 'Recommended', status: 'upcoming' },
];

export function buildScreeningRecommendations({ age = 28, gender = 'unspecified' } = {}) {
  const a = Number(age) || 28;
  const g = (gender || 'unspecified').toLowerCase();
  const list = [
    { id: 'scr-bp', title: 'Blood Pressure Screening', cadence: 'Every 1–2 years', dueNote: a >= 40 ? 'Annually recommended' : 'Baseline check', priority: a >= 40 ? 'due' : 'routine' },
    { id: 'scr-lipid', title: 'Lipid Panel (Cholesterol)', cadence: 'Every 4–5 years', dueNote: a >= 35 ? 'Consider closer tracking' : 'Routine preventive check', priority: 'routine' },
    { id: 'scr-dental', title: 'Dental & Oral Exam', cadence: 'Every 6–12 months', dueNote: 'Preventive hygiene check', priority: 'routine' },
    { id: 'scr-vision', title: 'Comprehensive Eye Exam', cadence: 'Every 2 years', dueNote: a >= 40 ? 'Annual glaucoma check' : 'Refraction & retina screen', priority: 'routine' },
  ];
  if (a >= 35) {
    list.push({ id: 'scr-a1c', title: 'Fasting Glucose / HbA1c', cadence: 'Every 3 years', dueNote: 'Metabolic & prediabetes screening', priority: 'due' });
  }
  if (a >= 45) {
    list.push({ id: 'scr-colon', title: 'Colorectal Cancer Screening', cadence: 'Per clinician schedule', dueNote: 'Recommended starting at age 45', priority: 'due' });
  }
  if (g === 'female' && a >= 21) {
    list.push({ id: 'scr-cerv', title: 'Cervical Screening (Pap/HPV)', cadence: 'Every 3–5 years', dueNote: 'Routine gynecology preventive check', priority: 'routine' });
  }
  if (g === 'female' && a >= 40) {
    list.push({ id: 'scr-mammo', title: 'Mammography Screening', cadence: 'Every 1–2 years', dueNote: 'Discuss cadence with clinician', priority: 'due' });
  }
  if (a >= 65) {
    list.push({ id: 'scr-dexa', title: 'Bone Density (DEXA) & Pneumococcal', cadence: 'Consult clinician', dueNote: 'Age-specific preventive review', priority: 'due' });
  }
  return list;
}

// ── Family / Caregiver Profiles ──────────────────────────────────────────
export const INITIAL_FAMILY_PROFILES = [
  {
    id: 'primary',
    name: 'Primary Account',
    relation: 'Self',
    age: 28,
    bloodGroup: 'O Positive (O+)',
    role: 'owner',
    consentGiven: true,
    emergencyAccess: true,
    conditions: '',
  },
];

// ── Wearable / Device Integrations ───────────────────────────────────────
export const WEARABLE_PROVIDERS = [
  {
    id: 'google_fit',
    name: 'Google Fit / Health Connect',
    mode: 'JSON / CSV import',
    note: 'REST API deprecated in favor of on-device Health Connect; import exported JSON/CSV.',
  },
  {
    id: 'apple_health',
    name: 'Apple HealthKit',
    mode: 'Export XML / JSON / CSV',
    note: 'iOS-native SDK only; export from Apple Health or upload summary CSV/JSON.',
  },
  {
    id: 'fitbit',
    name: 'Fitbit',
    mode: 'OAuth app required · file import',
    note: 'Live cloud sync requires a registered Fitbit OAuth app; CSV/JSON import works now.',
  },
  {
    id: 'garmin',
    name: 'Garmin Connect',
    mode: 'Partner API · file import',
    note: 'Live sync requires Garmin developer credentials; CSV/JSON import works now.',
  },
  {
    id: 'samsung_health',
    name: 'Samsung Health',
    mode: 'Android SDK · file import',
    note: 'Native Android SDK required for direct sync; CSV/JSON import works now.',
  },
];

export const INITIAL_WEARABLE_STATE = {
  devices: {
    google_fit: { connected: false, permissions: { steps: true, sleep: true, heartRate: true, hydration: false }, lastSync: '', lastStatus: 'Not imported' },
    apple_health: { connected: false, permissions: { steps: true, sleep: true, heartRate: true, hydration: false }, lastSync: '', lastStatus: 'Not imported' },
    fitbit: { connected: false, permissions: { steps: true, sleep: true, heartRate: true, hydration: false }, lastSync: '', lastStatus: 'Not imported' },
    garmin: { connected: false, permissions: { steps: true, sleep: true, heartRate: true, hydration: false }, lastSync: '', lastStatus: 'Not imported' },
    samsung_health: { connected: false, permissions: { steps: true, sleep: true, heartRate: true, hydration: false }, lastSync: '', lastStatus: 'Not imported' },
  },
  history: [],
};

export function parseWearableImportText(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) throw new Error('File is empty.');

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    const row = Array.isArray(parsed) ? parsed[0] || {} : parsed;
    const steps = row.steps ?? row.daily_steps ?? row.stepCount;
    const sleepHours = row.sleepHours ?? row.sleep_hours ?? row.sleep;
    const heartRate = row.heartRate ?? row.resting_hr ?? row.hr;
    const waterLiters = row.waterLiters ?? row.hydration_liters ?? row.water;
    return {
      steps: steps !== undefined ? Math.max(0, Math.round(Number(steps))) : null,
      sleepHours: sleepHours !== undefined ? Math.max(0, Math.round(Number(sleepHours) * 10) / 10) : null,
      heartRate: heartRate !== undefined ? Math.max(30, Math.round(Number(heartRate))) : null,
      waterLiters: waterLiters !== undefined ? Math.max(0, Math.round(Number(waterLiters) * 100) / 100) : null,
    };
  }

  // Simple CSV: header line + last data row (e.g. date,steps,sleep_hours,heart_rate,water_liters)
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) throw new Error('CSV must include a header row and at least one data row.');
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const values = lines[lines.length - 1].split(',').map((v) => v.trim());
  const getCol = (...names) => {
    const idx = headers.findIndex((h) => names.includes(h));
    return idx >= 0 && values[idx] !== '' ? Number(values[idx]) : NaN;
  };
  const s = getCol('steps', 'daily_steps', 'stepcount');
  const sl = getCol('sleep', 'sleep_hours', 'sleephours');
  const hr = getCol('hr', 'heart_rate', 'heartrate', 'resting_hr');
  const w = getCol('water', 'water_liters', 'waterliters', 'hydration');
  return {
    steps: Number.isFinite(s) ? Math.max(0, Math.round(s)) : null,
    sleepHours: Number.isFinite(sl) ? Math.max(0, Math.round(sl * 10) / 10) : null,
    heartRate: Number.isFinite(hr) ? Math.max(30, Math.round(hr)) : null,
    waterLiters: Number.isFinite(w) ? Math.max(0, Math.round(w * 100) / 100) : null,
  };
}

export function detectWearableConflicts(incoming, current, permissions) {
  const conflicts = [];
  if (permissions.steps && incoming.steps !== null && incoming.steps !== current.steps) {
    conflicts.push({ metric: 'steps', label: 'Daily steps', current: current.steps, incoming: incoming.steps, unit: 'steps' });
  }
  if (permissions.sleep && incoming.sleepHours !== null && Math.abs(incoming.sleepHours - current.sleepHours) >= 0.25) {
    conflicts.push({ metric: 'sleepHours', label: 'Sleep duration', current: current.sleepHours, incoming: incoming.sleepHours, unit: 'hrs' });
  }
  if (permissions.hydration && incoming.waterLiters !== null && Math.abs(incoming.waterLiters - current.waterLiters) >= 0.25) {
    conflicts.push({ metric: 'waterLiters', label: 'Hydration', current: current.waterLiters, incoming: incoming.waterLiters, unit: 'L' });
  }
  return conflicts;
}

// ── Calendar Export (.ics / Google Calendar / Outlook Web) ───────────────
function formatIcsDate(dateObj) {
  return dateObj.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(str) {
  return String(str || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function parseSlotStartDate(dateStr, slotStr = '09:00 AM') {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr || '') ? dateStr : new Date().toISOString().split('T')[0];
  const [y, m, d] = safeDate.split('-').map(Number);
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((slotStr || '').trim());
  let hours = 9;
  let mins = 0;
  if (match) {
    hours = Number(match[1]);
    mins = Number(match[2]);
    const meridiem = (match[3] || '').toUpperCase();
    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
  }
  return new Date(y, m - 1, d, hours, mins, 0);
}

export function buildIcsContent({ title, description = '', location = '', startDate, durationMinutes = 30 }) {
  const start = startDate instanceof Date && !Number.isNaN(startDate.getTime()) ? startDate : new Date();
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const uid = `hc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@healthcatch.ai`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HealthCatch AI//Care Reminders//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `LOCATION:${escapeIcsText(location)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Reminder: ${title}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadIcsEvent(opts) {
  const content = buildIcsContent(opts);
  const safeName = String(opts.filename || opts.title || 'healthcatch-event')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'healthcatch-event';
  downloadTextFile(`${safeName}.ics`, content, 'text/calendar;charset=utf-8');
}

export function buildGoogleCalendarUrl({ title, description = '', location = '', startDate, durationMinutes = 30 }) {
  const start = startDate instanceof Date && !Number.isNaN(startDate.getTime()) ? startDate : new Date();
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formatIcsDate(start)}/${formatIcsDate(end)}`,
    details: description,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildOutlookCalendarUrl({ title, description = '', location = '', startDate, durationMinutes = 30 }) {
  const start = startDate instanceof Date && !Number.isNaN(startDate.getTime()) ? startDate : new Date();
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: title,
    body: description,
    location,
    startdt: start.toISOString(),
    enddt: end.toISOString(),
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

// ── Browser Push / Notification Reminders ────────────────────────────────
export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendLocalNotification(title, body) {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
    });
    return true;
  } catch {
    return false;
  }
}

// ── Medication Adherence & Refill Helpers ────────────────────────────────
export function buildInitialAdherenceState() {
  return {
    reminderTime: '09:00',
    notificationsEnabled: false,
    caregiverName: '',
    caregiverPhone: '',
    caregiverAlerts: false,
    snoozedUntil: {},
    refillStock: { 1: 12, 2: 5, 3: 18 },
    weeklyMissed: [
      { day: 'Mon', missed: 0, total: 3 },
      { day: 'Tue', missed: 1, total: 3 },
      { day: 'Wed', missed: 0, total: 3 },
      { day: 'Thu', missed: 0, total: 3 },
      { day: 'Fri', missed: 1, total: 3 },
      { day: 'Sat', missed: 0, total: 3 },
      { day: 'Sun', missed: 0, total: 3 },
    ],
  };
}

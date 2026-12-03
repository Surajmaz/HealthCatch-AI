import { CRISIS_HOTLINES_GLOBAL, jsonResponse } from './_lib/clinical.js';

export async function GET() {
  return jsonResponse({ countries: CRISIS_HOTLINES_GLOBAL });
}

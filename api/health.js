import { cleanEnvValue, getModelsToTry, jsonResponse } from './_lib/clinical.js';

export async function GET() {
  const apiKey = cleanEnvValue('GEMINI_API_KEY');
  const models = getModelsToTry();

  return jsonResponse({
    status: 'healthy',
    service: 'HealthCatch AI API',
    version: '2.1.0',
    environment: process.env.VERCEL ? 'vercel' : 'local',
    api_key_configured: Boolean(apiKey),
    primary_model: apiKey ? models[0] : 'offline-clinical-advisor',
    models_available: [...models, 'offline-clinical-advisor'],
    timestamp: Date.now() / 1000,
  });
}

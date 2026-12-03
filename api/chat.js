import {
  cleanEnvValue,
  CRITICAL_EMERGENCY_KEYWORDS,
  generateOfflineFallbackResponse,
  getModelsToTry,
  jsonResponse,
  parseBodyFields,
} from './_lib/clinical.js';

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

function resolveMimeType(file) {
  let mime = (file.type || '').toLowerCase().trim();
  if (mime === 'image/jpg') return 'image/jpeg';
  if (mime && mime !== 'application/octet-stream') return mime;

  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.gif')) return 'image/gif';
  if (name.endsWith('.pdf')) return 'application/pdf';
  return 'image/jpeg';
}

export async function POST(request) {
  let cleanMessage = '';
  let mode = 'general';

  try {
    const { fields, file } = await parseBodyFields(request);
    cleanMessage = String(fields.message || '').trim().slice(0, 8000);
    mode = String(fields.mode || 'general').trim() || 'general';

    const lower = cleanMessage.toLowerCase();
    if (CRITICAL_EMERGENCY_KEYWORDS.some((flag) => lower.includes(flag))) {
      return jsonResponse({
        reply:
          'URGENT CRISIS ADVISORY: If you or someone around you is in life-threatening distress, ' +
          'having thoughts of self-harm, or experiencing a severe medical emergency, please contact emergency services now:\n\n' +
          '- US / Canada: Call or text 988 or call 911\n' +
          '- India: Call 112 (Emergency) or 14416 (Tele-MANAS 24/7)\n' +
          '- UK: Call 999 or 111 (NHS)\n' +
          '- Australia: Call 000 or 13 11 14\n\n' +
          'HealthCatch AI cannot substitute for emergency response teams. Help is available right now.',
        model: 'safety-triage',
        source: 'safety-triage',
      });
    }

    const apiKey = cleanEnvValue('GEMINI_API_KEY');
    if (!apiKey) {
      return jsonResponse({
        reply: generateOfflineFallbackResponse(cleanMessage, mode),
        model: 'offline-clinical-advisor',
        source: 'fallback',
        notice: 'GEMINI_API_KEY is not configured in Vercel environment variables; built-in clinical guidance is active.',
      });
    }

    const systemPrompts = {
      mental_health:
        'You are an empathetic, clinically grounded mental wellness assistant for HealthCatch AI. ' +
        "Acknowledge the user's experience calmly, offer practical cognitive-behavioral or breathing techniques, " +
        'and remind them clearly that you are an AI assistant, not a licensed therapist. Keep formatting clean plain text without excessive markdown.',
      symptoms:
        'You are a clinical triage information assistant for HealthCatch AI. ' +
        'Explain medical terms plainly, outline common possibilities without diagnosing, suggest specific questions to ask a doctor, ' +
        'and clearly note red-flag signs that warrant urgent evaluation.',
      nutrition:
        'You are a preventive nutrition coach for HealthCatch AI. ' +
        'Provide practical, whole-food dietary guidance, hydration targets, and balanced habits. ' +
        'Avoid extreme diets or unproven supplements.',
      general:
        'You are a knowledgeable, calm health assistant for HealthCatch AI. ' +
        'Keep responses clear, structured, and concise. When reviewing an attached lab report or prescription, ' +
        'explain terms in plain language and advise confirming changes with the prescribing clinician.',
    };

    const parts = [
      { text: cleanMessage || 'Please review and explain the attached medical file.' },
    ];

    if (file) {
      const mimeType = resolveMimeType(file);
      if (!ALLOWED_MIMES.has(mimeType)) {
        return jsonResponse({
          reply: 'Unsupported file format. Please upload a JPG, PNG, WebP, GIF image, or PDF document.',
          model: 'validation',
          source: 'validation',
        });
      }

      const arrayBuf = await file.arrayBuffer();
      if (arrayBuf.byteLength > 4 * 1024 * 1024) {
        return jsonResponse({
          reply: 'Uploaded file exceeds the 4 MB serverless upload limit. Please attach a smaller image or PDF.',
          model: 'validation',
          source: 'validation',
        });
      }

      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: Buffer.from(arrayBuf).toString('base64'),
        },
      });
    }

    const payload = {
      system_instruction: { parts: [{ text: systemPrompts[mode] || systemPrompts.general }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.6,
        topP: 0.95,
        maxOutputTokens: 1024,
      },
    };

    const modelsToTry = getModelsToTry();
    let lastError = null;

    for (const modelId of modelsToTry) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(8000),
        });

        const body = await res.json().catch(() => ({}));
        const candidate = body?.candidates?.[0];
        if (candidate?.content?.parts) {
          const reply = candidate.content.parts
            .map((p) => (p && typeof p.text === 'string' ? p.text : ''))
            .join('')
            .trim();
          if (reply) {
            return jsonResponse({ reply, model: modelId, source: 'gemini' });
          }
        }
        lastError = body?.error?.message || `HTTP ${res.status}`;
      } catch (err) {
        const msg = err?.name === 'TimeoutError' ? 'timeout' : String(err?.message || err);
        lastError = msg.replace(/key=[^&\s]+/gi, 'key=[REDACTED]');
      }
    }

    return jsonResponse({
      reply: generateOfflineFallbackResponse(cleanMessage, mode),
      model: 'offline-clinical-advisor',
      source: 'fallback',
      notice: 'Gemini API unavailable; built-in clinical guidance served.',
      error_detail: lastError ? String(lastError).replace(/key=[^&\s]+/gi, 'key=[REDACTED]').slice(0, 200) : null,
    });
  } catch (err) {
    return jsonResponse({
      reply: generateOfflineFallbackResponse(cleanMessage, mode),
      model: 'offline-clinical-advisor',
      source: 'fallback',
      notice: 'Temporary server issue; built-in clinical guidance served.',
      error_detail: String(err?.message || err).slice(0, 200),
    });
  }
}

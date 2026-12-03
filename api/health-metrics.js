import { jsonResponse, parseBodyFields } from './_lib/clinical.js';

export async function POST(request) {
  try {
    const { fields } = await parseBodyFields(request);
    const weightKg = Number(fields.weight_kg);
    const heightCm = Number(fields.height_cm);
    const age = Math.round(Number(fields.age));
    const gender = String(fields.gender || 'unspecified').trim().toLowerCase();
    const activityLevel = String(fields.activity_level || 'moderate').trim().toLowerCase();

    if (!(weightKg >= 10 && weightKg <= 400)) {
      return jsonResponse({ detail: 'Weight must be between 10 and 400 kg.' }, 400);
    }
    if (!(heightCm >= 40 && heightCm <= 260)) {
      return jsonResponse({ detail: 'Height must be between 40 and 260 cm.' }, 400);
    }
    if (!(age >= 1 && age <= 115)) {
      return jsonResponse({ detail: 'Age must be between 1 and 115 years.' }, 400);
    }

    const heightM = heightCm / 100.0;
    const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
    let bmiCategory = 'Normal (Healthy Weight)';
    if (bmi < 18.5) bmiCategory = 'Underweight';
    else if (bmi >= 30.0) bmiCategory = 'Obesity Range';
    else if (bmi >= 25.0) bmiCategory = 'Overweight';

    const bmrOffset = gender === 'male' ? 5 : gender === 'female' ? -161 : -78;
    const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + bmrOffset);

    const multipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9,
    };
    const multiplier = multipliers[activityLevel] || 1.55;
    const tdee = Math.round(bmr * multiplier);

    const maxHr = Math.max(100, 220 - age);
    const fatBurnZone = `${Math.floor(maxHr * 0.5)} - ${Math.floor(maxHr * 0.7)} bpm`;
    const aerobicZone = `${Math.floor(maxHr * 0.7)} - ${Math.floor(maxHr * 0.85)} bpm`;
    const dailyWaterLiters = Math.round(weightKg * 0.035 * 10) / 10;

    return jsonResponse({
      bmi,
      bmi_category: bmiCategory,
      bmr_calories: bmr,
      tdee_calories: tdee,
      daily_water_liters: dailyWaterLiters,
      max_heart_rate: maxHr,
      fat_burn_zone: fatBurnZone,
      aerobic_zone: aerobicZone,
    });
  } catch (err) {
    return jsonResponse({ detail: err.message || 'Invalid health metrics input' }, 400);
  }
}

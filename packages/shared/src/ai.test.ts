import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  appointmentAssistantRequestSchema,
  appointmentAssistantResponseSchema,
  digitalTriageRequestSchema,
  digitalTriageResponseSchema,
  foodCalorieRequestSchema,
  foodCalorieResponseSchema,
  recommendationRequestSchema,
  recommendationResponseSchema,
  resultExplanationRequestSchema,
  resultExplanationResponseSchema,
} from './ai';

const SESSION_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const HOSPITAL_ID = '3b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const DEPARTMENT_ID = '4b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const DOCTOR_ID = '5b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

test('appointment assistant request accepts supported locales and structured preferences', () => {
  for (const locale of ['tr', 'en', 'bg', 'ro', 'ar']) {
    const result = appointmentAssistantRequestSchema.safeParse({
      message: 'Çorlu şubesinde randevu arıyorum',
      locale,
      preferences: {
        hospitalId: HOSPITAL_ID,
        departmentId: DEPARTMENT_ID,
        doctorId: DOCTOR_ID,
        date: '2026-12-17',
      },
    });
    assert.equal(result.success, true);
  }
});

test('appointment assistant request rejects blank, long, malformed, and unsupported input', () => {
  assert.equal(
    appointmentAssistantRequestSchema.safeParse({ message: '  ', locale: 'tr' }).success,
    false,
  );
  assert.equal(
    appointmentAssistantRequestSchema.safeParse({ message: 'x'.repeat(1001), locale: 'tr' })
      .success,
    false,
  );
  assert.equal(
    appointmentAssistantRequestSchema.safeParse({
      message: 'Randevu',
      locale: 'tr',
      preferences: { hospitalId: 'not-a-uuid' },
    }).success,
    false,
  );
  assert.equal(
    appointmentAssistantRequestSchema.safeParse({
      message: 'Randevu',
      locale: 'de',
      preferences: { date: '2026-13-40' },
    }).success,
    false,
  );
  assert.equal(
    appointmentAssistantRequestSchema.safeParse({
      message: 'Randevu',
      locale: 'tr',
      preferences: { date: '2026-02-31' },
    }).success,
    false,
  );
});

test('appointment assistant response accepts real catalog slot details', () => {
  const result = appointmentAssistantResponseSchema.safeParse({
    sessionId: SESSION_ID,
    reply: 'Uygun saatleri buldum.',
    emergencyFlag: false,
    slots: [
      {
        hospitalId: HOSPITAL_ID,
        hospitalName: 'Çorlu',
        departmentId: DEPARTMENT_ID,
        departmentName: 'Kardiyoloji',
        doctorId: DOCTOR_ID,
        doctorName: 'Dr. Örnek',
        startsAt: '2026-12-17T09:00:00.000Z',
        endsAt: '2026-12-17T09:20:00.000Z',
      },
    ],
  });
  assert.equal(result.success, true);
});

test('appointment assistant response rejects more than five slots and invalid timestamps', () => {
  const slot = {
    hospitalId: HOSPITAL_ID,
    hospitalName: 'Çorlu',
    departmentId: DEPARTMENT_ID,
    departmentName: 'Kardiyoloji',
    doctorId: DOCTOR_ID,
    doctorName: 'Dr. Örnek',
    startsAt: '2026-12-17T09:00:00.000Z',
    endsAt: '2026-12-17T09:20:00.000Z',
  };
  const base = { sessionId: SESSION_ID, reply: 'Uygun saatler.', emergencyFlag: false };
  assert.equal(
    appointmentAssistantResponseSchema.safeParse({
      ...base,
      slots: Array.from({ length: 6 }, () => slot),
    }).success,
    false,
  );
  assert.equal(
    appointmentAssistantResponseSchema.safeParse({
      ...base,
      slots: [{ ...slot, startsAt: 'yarın' }],
    }).success,
    false,
  );
  assert.equal(
    appointmentAssistantResponseSchema.safeParse({
      ...base,
      slots: [{ ...slot, endsAt: slot.startsAt }],
    }).success,
    false,
  );
});

const APPOINTMENT_ID = '6b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const RESULT_ID = '7b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const SAMPLE_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

test('digital triage request and response validate cleanly', () => {
  assert.equal(
    digitalTriageRequestSchema.safeParse({
      appointmentId: APPOINTMENT_ID,
      locale: 'tr',
      chiefComplaint: 'İki gündür hafif baş ağrım var',
      durationDays: 2,
      severity: 'mild',
      symptoms: ['yorgunluk'],
    }).success,
    true,
  );
  assert.equal(
    digitalTriageRequestSchema.safeParse({
      appointmentId: 'bad-id',
      locale: 'tr',
      chiefComplaint: 'ab',
      severity: 'critical',
    }).success,
    false,
  );
  assert.equal(
    digitalTriageRequestSchema.safeParse({
      appointmentId: APPOINTMENT_ID,
      locale: 'tr',
      chiefComplaint: 'Baş ağrısı',
      severity: 'moderate',
      symptoms: Array.from({ length: 16 }, () => 'semptom'),
    }).success,
    false,
  );
  assert.equal(
    digitalTriageResponseSchema.safeParse({
      sessionId: SESSION_ID,
      summary: 'Özet oluşturuldu.',
      emergencyFlag: false,
      sentToHbys: true,
      hbysNoteId: 'HBYS-NOT-123',
      disclaimer: 'Bilgilendirme amaçlıdır.',
    }).success,
    true,
  );
});

test('result explanation request and response validate cleanly', () => {
  assert.equal(
    resultExplanationRequestSchema.safeParse({
      resultId: RESULT_ID,
      locale: 'en',
      question: 'What does this report mean?',
    }).success,
    true,
  );
  assert.equal(
    resultExplanationRequestSchema.safeParse({
      resultId: RESULT_ID,
      locale: 'tr',
      question: 'x'.repeat(501),
    }).success,
    false,
  );
  assert.equal(
    resultExplanationResponseSchema.safeParse({
      sessionId: SESSION_ID,
      explanation: 'Özet açıklama.',
      highlights: [{ code: 'GLU', name: 'Glukoz', status: 'normal', note: 'Aralık içinde.' }],
      emergencyFlag: false,
      disclaimer: 'Bilgilendirme amaçlıdır.',
    }).success,
    true,
  );
});

test('food calorie schema validates base64 image payload and rejects malformed input', () => {
  assert.equal(
    foodCalorieRequestSchema.safeParse({
      locale: 'tr',
      mealType: 'lunch',
      mimeType: 'image/png',
      imageBase64: SAMPLE_BASE64,
      description: 'Izgara tavuk ve salata',
    }).success,
    true,
  );
  assert.equal(
    foodCalorieRequestSchema.safeParse({
      locale: 'tr',
      mimeType: 'image/png',
      imageBase64: 'not-valid-base64!!!',
    }).success,
    false,
  );
  assert.equal(
    foodCalorieRequestSchema.safeParse({
      locale: 'tr',
      mimeType: 'image/gif',
      imageBase64: SAMPLE_BASE64,
    }).success,
    false,
  );
  assert.equal(
    foodCalorieRequestSchema.safeParse({
      locale: 'tr',
      mimeType: 'image/jpeg',
      imageBase64: 'A'.repeat(1_500_004),
    }).success,
    false,
  );
  assert.equal(
    foodCalorieResponseSchema.safeParse({
      sessionId: SESSION_ID,
      summary: 'Tahmini enerji aralığı.',
      estimatedKcalMin: 450,
      estimatedKcalMax: 600,
      macros: { proteinGrams: 30, carbsGrams: 45, fatGrams: 18 },
      confidence: 'low',
      emergencyFlag: false,
      disclaimer: 'Bilgilendirme amaçlıdır.',
    }).success,
    true,
  );
});

test('recommendation schema validates request, items, and max item limit', () => {
  assert.equal(
    recommendationRequestSchema.safeParse({
      locale: 'tr',
      focusArea: 'checkup',
      note: 'Yıllık kontrol planlamak istiyorum.',
    }).success,
    true,
  );
  assert.equal(
    recommendationRequestSchema.safeParse({
      locale: 'tr',
      note: 'x'.repeat(401),
    }).success,
    false,
  );
  const item = {
    category: 'checkup',
    title: 'Yıllık genel kontrol',
    description: 'Dahiliye polikliniği ile planlanabilir.',
    suggestedDepartmentSlug: 'dahiliye',
  };
  assert.equal(
    recommendationResponseSchema.safeParse({
      sessionId: SESSION_ID,
      summary: 'Genel öneriler.',
      items: [item],
      emergencyFlag: false,
      disclaimer: 'Bilgilendirme amaçlıdır.',
    }).success,
    true,
  );
  assert.equal(
    recommendationResponseSchema.safeParse({
      sessionId: SESSION_ID,
      summary: 'Genel öneriler.',
      items: Array.from({ length: 7 }, () => item),
      emergencyFlag: false,
      disclaimer: 'Bilgilendirme amaçlıdır.',
    }).success,
    false,
  );
});

test('appointment assistant response defaults suggestion arrays and recommendation supports suggestedService', () => {
  const parsedAssistant = appointmentAssistantResponseSchema.parse({
    sessionId: SESSION_ID,
    reply: 'Seçenekler aşağıda.',
    emergencyFlag: false,
    slots: [],
  });
  assert.deepEqual(parsedAssistant.suggestedDepartments, []);
  assert.deepEqual(parsedAssistant.suggestedDoctors, []);
  assert.deepEqual(parsedAssistant.followUpQuestions, []);

  const parsedRec = recommendationResponseSchema.parse({
    sessionId: SESSION_ID,
    summary: 'Öneriler.',
    items: [
      {
        category: 'checkup',
        title: 'Yıllık kontrol',
        description: 'Check-up paketi incelenebilir.',
        suggestedDepartmentSlug: 'dahiliye',
        suggestedService: {
          serviceCode: 'CHK-FULL',
          title: 'Kapsamlı Check-Up Paketi',
          departmentSlug: 'dahiliye',
          unitPrice: 4000,
          campaignId: null,
          campaignTitle: null,
        },
      },
    ],
    emergencyFlag: false,
    disclaimer: 'Bilgilendirme amaçlıdır.',
  });
  assert.equal(parsedRec.items[0]?.suggestedService?.serviceCode, 'CHK-FULL');
});

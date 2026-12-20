import { z } from 'zod';

export const APPOINTMENT_ASSISTANT_LOCALES = ['tr', 'en', 'bg', 'ro', 'ar'] as const;
export const appointmentAssistantLocaleSchema = z.enum(APPOINTMENT_ASSISTANT_LOCALES);
export type AppointmentAssistantLocale = z.infer<typeof appointmentAssistantLocaleSchema>;

const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateOnly(value: string): boolean {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export const appointmentAssistantPreferencesSchema = z.object({
  hospitalId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  doctorId: z.string().uuid().optional(),
  date: z
    .string()
    .regex(ISO_DATE_ONLY, 'Tarih YYYY-AA-GG biçiminde olmalıdır.')
    .refine(isValidDateOnly, 'Geçersiz tarih.')
    .optional(),
});
export type AppointmentAssistantPreferences = z.infer<typeof appointmentAssistantPreferencesSchema>;

export const appointmentAssistantRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  locale: appointmentAssistantLocaleSchema,
  preferences: appointmentAssistantPreferencesSchema.optional(),
});
export type AppointmentAssistantRequest = z.infer<typeof appointmentAssistantRequestSchema>;

export const appointmentAssistantSlotSchema = z
  .object({
    hospitalId: z.string().uuid(),
    hospitalName: z.string().min(1),
    departmentId: z.string().uuid(),
    departmentName: z.string().min(1),
    doctorId: z.string().uuid(),
    doctorName: z.string().min(1),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
  })
  .refine((slot) => Date.parse(slot.endsAt) > Date.parse(slot.startsAt), {
    message: 'Bitiş saati başlangıç saatinden sonra olmalıdır.',
    path: ['endsAt'],
  });
export type AppointmentAssistantSlot = z.infer<typeof appointmentAssistantSlotSchema>;

export const suggestedDepartmentSchema = z.object({
  departmentId: z.string().uuid(),
  hospitalId: z.string().uuid(),
  hospitalName: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  reason: z.string().min(1).max(200),
});
export type SuggestedDepartment = z.infer<typeof suggestedDepartmentSchema>;

export const suggestedDoctorSchema = z.object({
  doctorId: z.string().uuid(),
  departmentId: z.string().uuid(),
  hospitalId: z.string().uuid(),
  fullName: z.string().min(1),
  title: z.string(),
  departmentName: z.string().min(1),
  hospitalName: z.string().min(1),
});
export type SuggestedDoctor = z.infer<typeof suggestedDoctorSchema>;

export const appointmentAssistantResponseSchema = z.object({
  sessionId: z.string().uuid(),
  reply: z.string().min(1).max(2000),
  emergencyFlag: z.boolean(),
  slots: z.array(appointmentAssistantSlotSchema).max(5),
  suggestedDepartments: z.array(suggestedDepartmentSchema).max(3).default([]),
  suggestedDoctors: z.array(suggestedDoctorSchema).max(4).default([]),
  followUpQuestions: z.array(z.string().min(1).max(200)).max(3).default([]),
});
export type AppointmentAssistantResponse = z.infer<typeof appointmentAssistantResponseSchema>;

export const AI_LOCALES = APPOINTMENT_ASSISTANT_LOCALES;
export const aiLocaleSchema = appointmentAssistantLocaleSchema;
export type AiLocale = AppointmentAssistantLocale;

// --- Module 2: Digital Pre-Visit Triage ---
export const TRIAGE_SEVERITIES = ['mild', 'moderate', 'severe'] as const;
export const triageSeveritySchema = z.enum(TRIAGE_SEVERITIES);
export type TriageSeverity = z.infer<typeof triageSeveritySchema>;

export const digitalTriageRequestSchema = z.object({
  appointmentId: z.string().uuid(),
  locale: aiLocaleSchema,
  chiefComplaint: z.string().trim().min(3).max(500),
  durationDays: z.number().int().min(0).max(3650).nullable().optional(),
  severity: triageSeveritySchema,
  symptoms: z.array(z.string().trim().min(1).max(80)).max(15).optional(),
  additionalNotes: z.string().trim().max(600).optional(),
});
export type DigitalTriageRequest = z.infer<typeof digitalTriageRequestSchema>;

export const digitalTriageResponseSchema = z.object({
  sessionId: z.string().uuid(),
  summary: z.string().min(1).max(2000),
  emergencyFlag: z.boolean(),
  sentToHbys: z.boolean(),
  hbysNoteId: z.string().min(1).nullable(),
  disclaimer: z.string().min(1).max(500),
});
export type DigitalTriageResponse = z.infer<typeof digitalTriageResponseSchema>;

// --- Module 3: Result Explanation ---
export const resultExplanationRequestSchema = z.object({
  resultId: z.string().uuid(),
  patientId: z.string().uuid().optional(),
  locale: aiLocaleSchema,
  question: z.string().trim().max(500).optional(),
});
export type ResultExplanationRequest = z.infer<typeof resultExplanationRequestSchema>;

export const resultExplanationHighlightSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  status: z.enum(['normal', 'low', 'high']),
  note: z.string().min(1).max(300),
});
export type ResultExplanationHighlight = z.infer<typeof resultExplanationHighlightSchema>;

export const resultExplanationResponseSchema = z.object({
  sessionId: z.string().uuid(),
  explanation: z.string().min(1).max(2500),
  highlights: z.array(resultExplanationHighlightSchema).max(30),
  emergencyFlag: z.boolean(),
  disclaimer: z.string().min(1).max(500),
});
export type ResultExplanationResponse = z.infer<typeof resultExplanationResponseSchema>;

// --- Module 4: Food Photo Calorie Estimation ---
export const FOOD_MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export const foodMealTypeSchema = z.enum(FOOD_MEAL_TYPES);
export type FoodMealType = z.infer<typeof foodMealTypeSchema>;

export const FOOD_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const foodImageMimeTypeSchema = z.enum(FOOD_IMAGE_MIME_TYPES);
export type FoodImageMimeType = z.infer<typeof foodImageMimeTypeSchema>;

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

export const foodCalorieRequestSchema = z.object({
  locale: aiLocaleSchema,
  mealType: foodMealTypeSchema.optional(),
  mimeType: foodImageMimeTypeSchema,
  imageBase64: z
    .string()
    .trim()
    .min(16)
    .max(1_500_000)
    .refine((value) => value.length % 4 === 0 && BASE64_PATTERN.test(value), {
      message: 'Geçersiz görsel verisi.',
    }),
  description: z.string().trim().max(300).optional(),
});
export type FoodCalorieRequest = z.infer<typeof foodCalorieRequestSchema>;

export const foodCalorieResponseSchema = z.object({
  sessionId: z.string().uuid(),
  summary: z.string().min(1).max(2000),
  estimatedKcalMin: z.number().int().nonnegative(),
  estimatedKcalMax: z.number().int().nonnegative(),
  macros: z.object({
    proteinGrams: z.number().int().nonnegative(),
    carbsGrams: z.number().int().nonnegative(),
    fatGrams: z.number().int().nonnegative(),
  }),
  confidence: z.enum(['low', 'medium']),
  emergencyFlag: z.boolean(),
  disclaimer: z.string().min(1).max(500),
});
export type FoodCalorieResponse = z.infer<typeof foodCalorieResponseSchema>;

// --- Module 5: Personalized Recommendations ---
export const RECOMMENDATION_FOCUS_AREAS = ['general', 'checkup', 'preventive', 'followup'] as const;
export const recommendationFocusAreaSchema = z.enum(RECOMMENDATION_FOCUS_AREAS);
export type RecommendationFocusArea = z.infer<typeof recommendationFocusAreaSchema>;

export const recommendationRequestSchema = z.object({
  locale: aiLocaleSchema,
  focusArea: recommendationFocusAreaSchema.optional(),
  note: z.string().trim().max(400).optional(),
});
export type RecommendationRequest = z.infer<typeof recommendationRequestSchema>;

export const suggestedServiceSchema = z.object({
  serviceCode: z.string().min(1).max(64),
  title: z.string().min(1).max(160),
  departmentSlug: z.string().min(1).max(80).nullable(),
  unitPrice: z.number().positive(),
  campaignId: z.string().uuid().nullable(),
  campaignTitle: z.string().min(1).max(160).nullable(),
});
export type SuggestedService = z.infer<typeof suggestedServiceSchema>;

export const recommendationItemSchema = z.object({
  category: z.enum(['checkup', 'followup', 'preventive', 'preparation']),
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(500),
  suggestedDepartmentSlug: z.string().min(1).max(80).nullable(),
  suggestedService: suggestedServiceSchema.nullable().default(null),
});
export type RecommendationItem = z.infer<typeof recommendationItemSchema>;

export const recommendationResponseSchema = z.object({
  sessionId: z.string().uuid(),
  summary: z.string().min(1).max(2000),
  items: z.array(recommendationItemSchema).max(6),
  emergencyFlag: z.boolean(),
  disclaimer: z.string().min(1).max(500),
});
export type RecommendationResponse = z.infer<typeof recommendationResponseSchema>;

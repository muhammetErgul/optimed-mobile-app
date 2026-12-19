import type {
  AiLocale,
  AppointmentAssistantPreferences,
  AppointmentAssistantSlot,
  FoodImageMimeType,
  FoodMealType,
  RecommendationFocusArea,
  ResultTypeName,
  TriageSeverity,
} from '@optimed/shared';

export const AI_PROVIDER = Symbol('AI_PROVIDER');

export type AiModuleName =
  | 'appointment_assistant'
  | 'digital_triage'
  | 'result_explanation'
  | 'food_calorie'
  | 'recommendation';

export type RecommendationAgeGroup = 'child' | 'adult' | 'senior' | 'unknown';

interface BaseAiProviderInput {
  locale: AiLocale;
  promptVersion: string;
  systemPrompt: string;
  inputRedacted: string;
}

export interface AppointmentAssistantProviderInput extends BaseAiProviderInput {
  module: 'appointment_assistant';
  preferences: AppointmentAssistantPreferences;
  slots: AppointmentAssistantSlot[];
}

export interface DigitalTriageProviderInput extends BaseAiProviderInput {
  module: 'digital_triage';
  context: {
    departmentName: string;
    severity: TriageSeverity;
    durationDays: number | null;
    symptomCount: number;
  };
}

export interface ResultExplanationProviderInput extends BaseAiProviderInput {
  module: 'result_explanation';
  context: {
    resultType: ResultTypeName;
    title: string;
    metricCount: number;
    abnormalCount: number;
    hasReportText: boolean;
    hasQuestion: boolean;
  };
}

export interface FoodCalorieProviderInput extends BaseAiProviderInput {
  module: 'food_calorie';
  context: {
    mealType: FoodMealType;
    imageMimeType: FoodImageMimeType;
    imageSizeBytes: number;
    estimatedKcalMin: number;
    estimatedKcalMax: number;
  };
}

export interface RecommendationProviderInput extends BaseAiProviderInput {
  module: 'recommendation';
  context: {
    ageGroup: RecommendationAgeGroup;
    gender: string;
    recentDepartments: string[];
    abnormalMetricCount: number;
    upcomingAppointmentCount: number;
    focusArea: RecommendationFocusArea;
  };
}

export type AiProviderInput =
  | AppointmentAssistantProviderInput
  | DigitalTriageProviderInput
  | ResultExplanationProviderInput
  | FoodCalorieProviderInput
  | RecommendationProviderInput;

export interface AiProvider {
  readonly name: string;
  respond(input: AiProviderInput): Promise<string>;
}

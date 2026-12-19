import { AI_LOCALES, type AiLocale } from '@optimed/shared';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  estimateFoodCalories,
  explainResult,
  getRecommendations,
  submitDigitalTriage,
} from '@/services/aiModules';

export function useAiLocale(): AiLocale {
  const { i18n } = useTranslation();
  const base = i18n.language.split('-')[0];
  return AI_LOCALES.find((locale) => locale === base) ?? 'tr';
}

export function useDigitalTriage() {
  return useMutation({ mutationFn: submitDigitalTriage });
}

export function useResultExplanation() {
  return useMutation({ mutationFn: explainResult });
}

export function useFoodCalorie() {
  return useMutation({ mutationFn: estimateFoodCalories });
}

export function useRecommendations() {
  return useMutation({ mutationFn: getRecommendations });
}

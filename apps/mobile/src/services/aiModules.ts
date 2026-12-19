import { api } from './api';
import { createAiModulesApi } from './aiModulesApi';

export const {
  submitDigitalTriage,
  explainResult,
  estimateFoodCalories,
  getRecommendations,
} = createAiModulesApi(api);

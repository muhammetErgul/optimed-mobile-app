import {
  digitalTriageResponseSchema,
  foodCalorieResponseSchema,
  recommendationResponseSchema,
  resultExplanationResponseSchema,
  type DigitalTriageRequest,
  type DigitalTriageResponse,
  type FoodCalorieRequest,
  type FoodCalorieResponse,
  type RecommendationRequest,
  type RecommendationResponse,
  type ResultExplanationRequest,
  type ResultExplanationResponse,
} from '@optimed/shared';
import type { ApiClient } from './apiClient';

export function createAiModulesApi(client: Pick<ApiClient, 'post'>) {
  return {
    submitDigitalTriage(request: DigitalTriageRequest): Promise<DigitalTriageResponse> {
      return client.post('/v1/ai/triage', {
        body: request,
        schema: digitalTriageResponseSchema,
      });
    },
    explainResult(request: ResultExplanationRequest): Promise<ResultExplanationResponse> {
      return client.post('/v1/ai/results/explain', {
        body: request,
        schema: resultExplanationResponseSchema,
      });
    },
    estimateFoodCalories(request: FoodCalorieRequest): Promise<FoodCalorieResponse> {
      return client.post('/v1/ai/nutrition/estimate', {
        body: request,
        schema: foodCalorieResponseSchema,
      });
    },
    getRecommendations(request: RecommendationRequest): Promise<RecommendationResponse> {
      return client.post('/v1/ai/recommendations', {
        body: request,
        schema: recommendationResponseSchema,
      });
    },
  };
}

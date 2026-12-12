import { apiClient } from './client';
import { endpoints } from './endpoints';

export type HealthStatus = {
  status: 'ok' | 'error';
  checks?: Record<string, unknown>;
  timestamp: string;
};

export function checkHealth() {
  return apiClient.get<HealthStatus>(endpoints.health.check, { skipRefresh: true });
}

export function checkLiveness() {
  return apiClient.get<HealthStatus>(endpoints.health.live, { skipRefresh: true });
}

export function checkDependencies() {
  return apiClient.get<HealthStatus>(endpoints.health.dependencies, {
    skipRefresh: true,
  });
}

export function checkReadiness() {
  return apiClient.get<HealthStatus>(endpoints.health.ready, { skipRefresh: true });
}

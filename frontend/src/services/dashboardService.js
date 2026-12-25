import api from './api';
import { demoStore, isDemoModeActive, shouldFallbackToDemo } from './demoStore';

async function withFallback(remoteCall, demoCall) {
  if (isDemoModeActive()) return demoCall();
  try {
    return await remoteCall();
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return demoCall();
    }
    throw err;
  }
}

export const dashboardService = {
  getStats: () =>
    withFallback(
      () => api.get('/dashboard/stats').then((r) => r.data),
      () => demoStore.getDashboardStats()
    ),
  getHealth: () => api.get('/health').then((r) => r.data),
};

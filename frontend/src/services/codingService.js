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

export const codingService = {
  generateTask: (payload) =>
    withFallback(
      () => api.post('/coding/generate', payload).then((r) => r.data),
      () => demoStore.generateTask(payload)
    ),
  evaluateCode: (payload) =>
    withFallback(
      () => api.post('/coding/evaluate', payload).then((r) => r.data),
      () => demoStore.evaluateCode(payload)
    ),
};

import api from './api';

export const codingService = {
  generateTask: (payload) => api.post('/coding/generate', payload).then((r) => r.data),
  evaluateCode: (payload) => api.post('/coding/evaluate', payload).then((r) => r.data),
};

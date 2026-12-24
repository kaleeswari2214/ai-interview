import api from './api';

export const dashboardService = {
  getStats: () => api.get('/dashboard/stats').then((r) => r.data),
  getHealth: () => api.get('/health').then((r) => r.data),
};

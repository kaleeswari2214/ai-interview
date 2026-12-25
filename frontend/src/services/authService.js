import api from './api';
import {
  demoStore,
  disableDemoMode,
  isDemoModeActive,
  shouldFallbackToDemo,
} from './demoStore';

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

export const authService = {
  register: (payload) =>
    withFallback(
      () => api.post('/auth/register', payload).then((r) => r.data),
      () => demoStore.register(payload)
    ),
  login: (payload) =>
    withFallback(
      () => api.post('/auth/login', payload).then((r) => r.data),
      () => demoStore.login(payload)
    ),
  logout: async () => {
    if (isDemoModeActive()) return demoStore.logout();
    disableDemoMode();
    return api.post('/auth/logout').then((r) => r.data);
  },
  forgotPassword: (email) =>
    withFallback(
      () => api.post('/auth/forgot-password', { email }).then((r) => r.data),
      () => demoStore.forgotPassword(email)
    ),
  resetPassword: (payload) =>
    withFallback(
      () => api.post('/auth/reset-password', payload).then((r) => r.data),
      () => demoStore.resetPassword(payload)
    ),
  getMe: () =>
    withFallback(
      () => api.get('/auth/me').then((r) => r.data),
      () => demoStore.getMe()
    ),
  updateProfile: (payload) =>
    withFallback(
      () => api.put('/auth/profile', payload).then((r) => r.data),
      () => demoStore.updateProfile(payload)
    ),
  changePassword: (payload) =>
    withFallback(
      () => api.put('/auth/change-password', payload).then((r) => r.data),
      () => demoStore.changePassword(payload)
    ),
};

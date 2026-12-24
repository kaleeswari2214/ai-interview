import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 90000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('interviq_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const isAuthRoute =
      error?.config?.url?.includes('/auth/login') ||
      error?.config?.url?.includes('/auth/register');

    if (status === 401 && !isAuthRoute) {
      localStorage.removeItem('interviq_token');
      localStorage.removeItem('interviq_user');
      if (window.location.pathname !== '/login') {
        window.dispatchEvent(new CustomEvent('interviq:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;

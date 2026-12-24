import api from './api';

export const adminService = {
  getStats: () => api.get('/admin/stats').then((r) => r.data),
  listUsers: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id, is_active) =>
    api.patch(`/admin/users/${id}/status`, { is_active }).then((r) => r.data),
  updateUserRole: (id, role) =>
    api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((r) => r.data),
  listInterviews: (params) => api.get('/admin/interviews', { params }).then((r) => r.data),
  deleteInterview: (id) => api.delete(`/admin/interviews/${id}`).then((r) => r.data),
};

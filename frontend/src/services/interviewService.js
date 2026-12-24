import api from './api';

export const interviewService = {
  createInterview: (payload) => api.post('/interviews', payload).then((r) => r.data),
  listInterviews: (params) => api.get('/interviews', { params }).then((r) => r.data),
  getQuestionBank: (params) => api.get('/interviews/question-bank', { params }).then((r) => r.data),
  getInterview: (id) => api.get(`/interviews/${id}`).then((r) => r.data),
  submitAnswer: (interviewId, questionId, payload) =>
    api.post(`/interviews/${interviewId}/questions/${questionId}/answer`, payload).then((r) => r.data),
  getCorrectAnswer: (interviewId, questionId) =>
    api.get(`/interviews/${interviewId}/questions/${questionId}/correct-answer`).then((r) => r.data),
  updateProgress: (interviewId, payload) =>
    api.put(`/interviews/${interviewId}/progress`, payload).then((r) => r.data),
  completeInterview: (interviewId, payload) =>
    api.post(`/interviews/${interviewId}/complete`, payload).then((r) => r.data),
  getReport: (interviewId) => api.get(`/interviews/${interviewId}/report`).then((r) => r.data),
  deleteInterview: (interviewId) => api.delete(`/interviews/${interviewId}`).then((r) => r.data),
};

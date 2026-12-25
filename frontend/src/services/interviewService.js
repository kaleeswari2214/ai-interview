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

export const interviewService = {
  createInterview: (payload) =>
    withFallback(
      () => api.post('/interviews', payload).then((r) => r.data),
      () => demoStore.createInterview(payload)
    ),
  listInterviews: (params) =>
    withFallback(
      () => api.get('/interviews', { params }).then((r) => r.data),
      () => demoStore.listInterviews(params)
    ),
  getQuestionBank: (params) =>
    withFallback(
      () => api.get('/interviews/question-bank', { params }).then((r) => r.data),
      () => demoStore.getQuestionBank(params)
    ),
  getInterview: (id) =>
    withFallback(
      () => api.get(`/interviews/${id}`).then((r) => r.data),
      () => demoStore.getInterview(id)
    ),
  submitAnswer: (interviewId, questionId, payload) =>
    withFallback(
      () =>
        api
          .post(`/interviews/${interviewId}/questions/${questionId}/answer`, payload)
          .then((r) => r.data),
      () => demoStore.submitAnswer(interviewId, questionId, payload)
    ),
  getCorrectAnswer: (interviewId, questionId) =>
    withFallback(
      () =>
        api
          .get(`/interviews/${interviewId}/questions/${questionId}/correct-answer`)
          .then((r) => r.data),
      () => demoStore.getCorrectAnswer(interviewId, questionId)
    ),
  updateProgress: (interviewId, payload) =>
    withFallback(
      () => api.put(`/interviews/${interviewId}/progress`, payload).then((r) => r.data),
      () => demoStore.updateProgress(interviewId, payload)
    ),
  completeInterview: (interviewId, payload) =>
    withFallback(
      () => api.post(`/interviews/${interviewId}/complete`, payload).then((r) => r.data),
      () => demoStore.completeInterview(interviewId, payload)
    ),
  getReport: (interviewId) =>
    withFallback(
      () => api.get(`/interviews/${interviewId}/report`).then((r) => r.data),
      () => demoStore.getReport(interviewId)
    ),
  deleteInterview: (interviewId) =>
    withFallback(
      () => api.delete(`/interviews/${interviewId}`).then((r) => r.data),
      () => demoStore.deleteInterview(interviewId)
    ),
};

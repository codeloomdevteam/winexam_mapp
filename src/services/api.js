import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, STORAGE_KEYS } from '../constants';

// ── Axios instance ────────────────────────────────────────────
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor — JWT for admin only ──────────────────
api.interceptors.request.use(async (config) => {
  const url = config.url || '';
  const isAdmin = url.startsWith('/admin') && !url.endsWith('/login');
  if (isAdmin) {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN);
    if (token) config.headers.Authorization = 'Bearer ' + token;
  } else {
    delete config.headers.Authorization;
    if (config.headers.common) delete config.headers.common.Authorization;
  }
  return config;
});

// ── Normalize quiz boolean fields from backend ────────────────
// Spring Boot boolean isFree → JSON "free" (primitive)
// Spring Boot Boolean isFree → JSON "isFree" (object)
const normalizeQuiz = (q) => {
  if (!q || typeof q !== 'object') return q;
  const isFree = q.isFree === true || q.free === true;
  const isPublished = q.isPublished !== false && q.published !== false;
  return { ...q, isFree, free: isFree, isPublished, published: isPublished };
};

// ── Response interceptor — normalize quiz data ────────────────
api.interceptors.response.use((response) => {
  const url = response.config?.url || '';
  if (url.includes('/quizzes')) {
    if (Array.isArray(response.data)) {
      response.data = response.data.map(normalizeQuiz);
    } else if (response.data && typeof response.data === 'object') {
      response.data = normalizeQuiz(response.data);
    }
  }
  return response;
}, (error) => Promise.reject(error));

// ══════════════════════════════════════════════════════════════
// CUSTOMER API
// ══════════════════════════════════════════════════════════════
export const customerAPI = {
  getCategories: () =>
    api.get('/customer/categories'),

  getSubcategories: (categoryId) =>
    api.get('/customer/subcategories', { params: { categoryId } }),

  getQuizzes: (subcategoryId, uuid) =>
    api.get('/customer/quizzes', { params: { subcategoryId, uuid } }),

  getQuestions: (quizId) =>
    api.get('/customer/quizzes/' + quizId + '/questions'),

  // Search questions across all published quizzes
  searchQuestions: (keyword) =>
    api.get('/customer/questions/search', { params: { keyword } }),

  // Payment slip upload — direct axios, no auth header
  submitPayment: async (uuid, categoryId, name, phone, email, imageUri) => {
    const formData = new FormData();
    formData.append('uuid', uuid);
    formData.append('categoryId', String(categoryId));
    formData.append('name', name);
    formData.append('phone', phone);
    formData.append('email', email);
    const ext = imageUri.split('.').pop() || 'jpg';
    const mimeType = ext === 'pdf' ? 'application/pdf' : 'image/' + ext;
    formData.append('slipImage', {
      uri: imageUri,
      name: 'slip_' + uuid + '.' + ext,
      type: mimeType,
    });
    return axios.post(API_BASE_URL + '/customer/payments/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    });
  },

  validateCode: (uuid, categoryId, approvalCode) =>
    api.post('/customer/validate', { uuid, categoryId, approvalCode }),

  checkEligibility: (uuid, categoryId) =>
    api.get('/customer/eligibility', { params: { uuid, categoryId } }),

  registerDevice: (uuid, fcmToken) =>
    api.post('/customer/device/register', { uuid, fcmToken }),
};

// ══════════════════════════════════════════════════════════════
// ADMIN API
// ══════════════════════════════════════════════════════════════
export const adminAPI = {
  // ── Auth ──────────────────────────────────────────────────
  login: (username, password) =>
    api.post('/admin/login', { username, password }),

  // ── Categories ────────────────────────────────────────────
  getCategories: () => api.get('/admin/categories'),
  createCategory: (data) => api.post('/admin/categories', data),
  updateCategory: (id, data) => api.put('/admin/categories/' + id, data),
  deleteCategory: (id) => api.delete('/admin/categories/' + id),

  // ── Subcategories ─────────────────────────────────────────
  getSubcategories: (categoryId) =>
    api.get('/admin/subcategories', { params: { categoryId } }),
  createSubcategory: (data) => api.post('/admin/subcategories', data),
  updateSubcategory: (id, data) => api.put('/admin/subcategories/' + id, data),
  deleteSubcategory: (id) => api.delete('/admin/subcategories/' + id),

  // ── Quizzes ───────────────────────────────────────────────
  getQuizzes: () => api.get('/admin/quizzes'),
  getQuizzesBySubcategory: (subcategoryId) =>
    api.get('/admin/quizzes', { params: { subcategoryId } }),
  createQuiz: (data) => api.post('/admin/quizzes', data),
  updateQuiz: (id, data) => api.put('/admin/quizzes/' + id, data),
  deleteQuiz: (id) => api.delete('/admin/quizzes/' + id),

  // ── Questions — JSON (no image) ───────────────────────────
  getQuestions: (quizId) =>
    api.get('/admin/quizzes/' + quizId + '/questions'),

  createQuestion: (quizId, data) =>
    api.post('/admin/quizzes/' + quizId + '/questions', data),

  updateQuestion: (questionId, data) =>
    api.put('/admin/questions/' + questionId, data),

  deleteQuestion: (questionId) =>
    api.delete('/admin/questions/' + questionId),

  // ── Questions — Multipart (with image) ───────────────────
  createQuestionWithImage: (quizId, formData) =>
    api.post('/admin/quizzes/' + quizId + '/questions/with-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    }),

  updateQuestionWithImage: (questionId, formData) =>
    api.put('/admin/questions/' + questionId + '/with-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    }),

  // ── Payments ──────────────────────────────────────────────
  getPendingPayments: () => api.get('/admin/payments/pending'),
  getAllPayments: () => api.get('/admin/payments'),
  approvePayment: (paymentId) =>
    api.post('/admin/payments/' + paymentId + '/approve', {}),
  rejectPayment: (paymentId, reason) =>
    api.post('/admin/payments/' + paymentId + '/reject', reason || ''),

  // ── Settings ──────────────────────────────────────────────
  getPaymentInfo: () => api.get('/admin/payment-info'),
  updatePaymentInfo: (data) => api.put('/admin/payment-info', data),

  // ── Security — change password & PIN ──────────────────────
  changePassword: (data) => api.post('/admin/security/change-password', data),
  changePin: (data) => api.post('/admin/security/change-pin', data),
};

export default api;

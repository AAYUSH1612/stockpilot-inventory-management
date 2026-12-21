import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach JWT bearer token to every outgoing request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('stockpilot_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Clear local session cleanly when the backend reports an expired/invalid token
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem('stockpilot_token');
      localStorage.removeItem('stockpilot_user');
      window.dispatchEvent(new Event('stockpilot:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.message === 'Network Error') {
    return 'Cannot reach the server. Please verify the backend API is running.';
  }
  return error?.message || fallback;
};

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (payload) => api.put('/auth/profile', payload),
  changePassword: (payload) => api.put('/auth/password', payload),
};

export const productAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (payload) => api.post('/products', payload),
  update: (id, payload) => api.put(`/products/${id}`, payload),
  remove: (id) => api.delete(`/products/${id}`),
};

export const stockAPI = {
  stockIn: (payload) => api.post('/stock/in', payload),
  stockOut: (payload) => api.post('/stock/out', payload),
  getMovements: (params) => api.get('/stock/movements', { params }),
  getLowStock: (params) => api.get('/stock/low-stock', { params }),
};

export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getMovements: (params) => api.get('/dashboard/movements', { params }),
  getCategorySummary: () => api.get('/dashboard/category-summary'),
};

export default api;

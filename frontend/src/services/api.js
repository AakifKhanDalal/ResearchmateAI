import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rm_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  me: () => api.get('/api/auth/me'),
};

export const dashboardAPI = {
  getStats: () => api.get('/api/dashboard/statistics'),
};

export const documentAPI = {
  list: () => api.get('/api/documents'),
  upload: (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/api/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    });
  },
  remove: (id) => api.delete(`/api/documents/${id}`),
};

export const chatAPI = {
  ask: (payload) => api.post('/api/chat/ask', payload),
  listConversations: () => api.get('/api/conversations'),
  createConversation: (title = 'New Research') => api.post('/api/chat/conversations', { title }),
  getMessages: (id) => api.get(`/api/chat/conversations/${id}/messages`),
  renameConversation: (id, title) => api.patch(`/api/conversations/${id}`, { title }),
  deleteConversation: (id) => api.delete(`/api/conversations/${id}`),
};

export const evaluationAPI = {
  run: (payload) => api.post('/api/evaluation/run', payload),
  results: () => api.get('/api/evaluation/results'),
  metrics: () => api.get('/api/evaluation/metrics'),
};

export default api;
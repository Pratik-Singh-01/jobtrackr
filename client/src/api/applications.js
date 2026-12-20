import { api } from './client';

export const applicationsApi = {
  list: (params) => api.get('/applications', { params }).then((r) => r.data),
  get: (id) => api.get(`/applications/${id}`).then((r) => r.data),
  create: (data) => api.post('/applications', data).then((r) => r.data),
  update: (id, data) => api.patch(`/applications/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/applications/${id}`),
  stats: () => api.get('/applications/stats').then((r) => r.data),
};

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const STATUSES = [
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'applied', label: 'Applied' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'rejected', label: 'Rejected' },
];

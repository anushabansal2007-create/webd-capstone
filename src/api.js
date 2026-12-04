import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

// Attach the JWT to every request.
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('se_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// An expired/invalid session sends the user back to the right login page.
api.interceptors.response.use(
  (r) => r,
  (e) => {
    const url = e.config?.url || '';
    if (e.response?.status === 401 && localStorage.getItem('se_token') && !url.includes('/login')) {
      const admin = window.location.pathname.startsWith('/admin');
      localStorage.removeItem('se_token');
      window.location.href = admin ? '/admin/login' : '/login';
    }
    return Promise.reject(e);
  }
);

export const errMsg = (e) => e.response?.data?.message || (e.request ? 'Cannot reach the server. Is the backend running?' : e.message) || 'Something went wrong';
export const fieldErrors = (e) => e.response?.data?.errors || {};

// Documents are protected, so fetch them with the JWT and open the blob in a new tab.
export async function openDocument(id) {
  const w = window.open('', '_blank');
  try {
    const r = await api.get(`/documents/${id}/file`, { responseType: 'blob' });
    const url = URL.createObjectURL(r.data);
    if (w) w.location.href = url; else window.location.href = url;
  } catch (e) {
    if (w) w.close();
    throw e;
  }
}

export default api;

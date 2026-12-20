import axios from 'axios';

export const TOKEN_KEY = 'jobtrackr_token';

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  timeout: 10000,
});

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401 from a protected endpoint, drop the stale token and notify the app.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthRoute = err.config?.url?.startsWith('/auth/login') || err.config?.url?.startsWith('/auth/register');
    if (err.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(err);
  }
);

/** Turns any axios error into a user-friendly message plus optional field errors. */
export function parseError(err) {
  if (!err.response) {
    return { message: 'Cannot reach the server. Check your connection and try again.', fields: {} };
  }
  const { message = 'Something went wrong', details = [] } = err.response.data?.error || {};
  const fields = Object.fromEntries(details.map((d) => [d.field, d.message]));
  return { message, fields };
}

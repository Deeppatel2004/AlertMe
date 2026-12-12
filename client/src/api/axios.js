import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Before every request, attach the login token if we have one
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('alertme_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the server says the token is invalid or expired, log the user out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute = error.config?.url?.startsWith('/auth/login') ||
      error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('alertme_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
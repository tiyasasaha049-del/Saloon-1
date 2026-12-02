import axios from 'axios';

export const getBackendOrigin = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim().replace(/\/api\/?$/, '').replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const { protocol, hostname, port, origin } = window.location;
    if (protocol === 'http:' || protocol === 'https:') {
      if (port === '5173' || hostname === 'localhost' || hostname === '127.0.0.1') {
        return `${protocol}//${hostname}:5000`;
      }
      return origin;
    }
  }
  return 'http://localhost:5000';
};

const API_BASE_URL = `${getBackendOrigin()}/api`;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 5000,
});

// Intercept requests to add JWT token if available
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('aura_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept responses for global error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // If backend isn't running, don't crash the UI — allow frontend state to operate
    console.warn('API request encountered error or backend offline:', error.message);
    return Promise.reject(error);
  }
);

export default apiClient;

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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

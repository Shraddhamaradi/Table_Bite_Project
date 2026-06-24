import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000/api`;

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Add a request interceptor to include the auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    console.log('Frontend Auth Debug: token from storage:', token);
    console.log(localStorage.getItem("token")); // Requirement #8
    
    if (token && token !== 'null' && token !== 'undefined') {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor for easier debugging
api.interceptors.response.use(
  (response) => {
    console.log(`API Response [${response.config.method.toUpperCase()} ${response.config.url}]:`, response.data);
    return response;
  },
  (error) => {
    console.error(`API Error [${error.config?.method?.toUpperCase()} ${error.config?.url}]:`, error.response?.data || error.message);
    
    // Handle unauthorized/expired token
    if (error.response?.status === 401) {
      console.warn('Frontend: Unauthorized access - clearing token and redirecting');
      localStorage.removeItem('token');
      localStorage.removeItem('adminRole');
      if (!window.location.pathname.includes('/auth')) {
        window.location.href = '/admin/auth';
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;

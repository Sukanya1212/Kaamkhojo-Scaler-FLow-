import axios from 'axios';

// Base API client configured for easy backend integration (Node.js/Express)
const baseURL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) 
  ? import.meta.env.VITE_API_URL 
  : 'http://localhost:5000/api';

const api = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for unified error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.warn('[KaamKhojo API]', error.message);
    return Promise.reject(error);
  }
);

export default api;

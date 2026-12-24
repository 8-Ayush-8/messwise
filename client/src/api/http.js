import axios from 'axios';
import { getToken } from '../utils/token';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  timeout: 90000, // a sleeping demo server can take about a minute to wake
});

// Adds the login token to every request.
http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default http;

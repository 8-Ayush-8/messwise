import http from './http';

export const registerRequest = async (details) =>
  (await http.post('/auth/register', details)).data;

export const loginRequest = async (details) => (await http.post('/auth/login', details)).data;

export const meRequest = async () => (await http.get('/auth/me')).data;

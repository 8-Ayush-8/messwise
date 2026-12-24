import http from './http';

export const getForecast = async (date, mealType) =>
  (await http.get('/forecast', { params: { date, mealType } })).data;

export const listAttendance = async (from, to) =>
  (await http.get('/manager/attendance', { params: { from, to } })).data.logs;

export const saveAttendance = async (log) =>
  (await http.post('/manager/attendance', log)).data.log;

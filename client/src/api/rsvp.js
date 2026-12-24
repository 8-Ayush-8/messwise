import http from './http';

export const myRsvps = async () => (await http.get('/rsvp/me')).data.rsvps;

export const saveRsvp = async (rsvp) => (await http.post('/rsvp', rsvp)).data.rsvp;

export const rsvpSummary = async (date) =>
  (await http.get('/rsvp/summary', { params: { date } })).data;

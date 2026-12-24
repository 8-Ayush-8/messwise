import http from './http';

export const myRatings = async (from, to) =>
  (await http.get('/ratings/me', { params: { from, to } })).data.ratings;

export const saveRating = async (rating) => (await http.post('/ratings', rating)).data.rating;

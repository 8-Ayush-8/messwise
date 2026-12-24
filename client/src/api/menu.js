import http from './http';

export const listMenus = async (from, to) =>
  (await http.get('/menu', { params: { from, to } })).data.menus;

export const getMenu = async (id) => (await http.get(`/menu/${id}`)).data.menu;

export const createMenu = async (menu) => (await http.post('/menu', menu)).data.menu;

export const updateMenu = async (id, menu) => (await http.put(`/menu/${id}`, menu)).data.menu;

export const deleteMenu = async (id) => {
  await http.delete(`/menu/${id}`);
};

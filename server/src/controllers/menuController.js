const menuService = require('../services/menuService');

async function list(req, res) {
  res.json({ menus: await menuService.list(req.query) });
}

async function get(req, res) {
  res.json({ menu: await menuService.get(req.params.id) });
}

async function create(req, res) {
  res.status(201).json({ menu: await menuService.create(req.body, req.user.id) });
}

async function update(req, res) {
  res.json({ menu: await menuService.update(req.params.id, req.body) });
}

async function remove(req, res) {
  await menuService.remove(req.params.id);
  res.status(204).end();
}

module.exports = { list, get, create, update, remove };

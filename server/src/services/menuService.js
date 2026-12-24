const Menu = require('../models/Menu');
const { HttpError } = require('../middleware/errorHandler');
const { dateRange } = require('../utils/date');

// Keeps only the fields a client is allowed to set.
const menuFields = ({ date, meals }) => ({
  date,
  meals: meals.map(({ type, dishes }) => ({
    type,
    dishes: dishes.map(({ name }) => ({ name })),
  })),
});

function found(menu) {
  if (!menu) throw new HttpError(404, 'Menu not found');
  return menu;
}

const list = ({ from, to }) => Menu.find(dateRange(from, to)).sort({ date: 1 });

const get = async (id) => found(await Menu.findById(id));

const create = (data, userId) => Menu.create({ ...menuFields(data), createdBy: userId });

const update = async (id, data) =>
  found(
    await Menu.findByIdAndUpdate(id, menuFields(data), {
      returnDocument: 'after',
      runValidators: true,
    })
  );

const remove = async (id) => found(await Menu.findByIdAndDelete(id));

module.exports = { list, get, create, update, remove };

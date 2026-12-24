const mongoose = require('mongoose');
const { dayField, mealTypeField, userRefField } = require('./fields');

const dishSchema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true } },
  { _id: false }
);

const mealSchema = new mongoose.Schema(
  { type: mealTypeField, dishes: [dishSchema] },
  { _id: false }
);

const menuSchema = new mongoose.Schema(
  {
    date: { ...dayField, unique: true }, // one menu per date
    meals: [mealSchema],
    createdBy: userRefField,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('Menu', menuSchema);

const mongoose = require('mongoose');
const { dayField, mealTypeField, userRefField } = require('./fields');

const ratingSchema = new mongoose.Schema(
  {
    user: userRefField,
    date: dayField,
    mealType: mealTypeField,
    score: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'score must be a whole number' },
    },
    comment: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// One rating per student for each meal.
ratingSchema.index({ user: 1, date: 1, mealType: 1 }, { unique: true });

module.exports = mongoose.model('Rating', ratingSchema);

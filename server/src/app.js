const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const menuRoutes = require('./routes/menuRoutes');
const rsvpRoutes = require('./routes/rsvpRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const forecastRoutes = require('./routes/forecastRoutes');
const managerRoutes = require('./routes/managerRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/rsvp', rsvpRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/forecast', forecastRoutes);
app.use('/api/manager/attendance', managerRoutes);

// These two must stay last.
app.use(notFound);
app.use(errorHandler);

module.exports = app;

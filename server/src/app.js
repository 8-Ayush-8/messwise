const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

// Routes are added here in later tasks.

// These two must stay last.
app.use(notFound);
app.use(errorHandler);

module.exports = app;

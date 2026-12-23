const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const app = require('./app');
const { connectDB } = require('./config/db');
const { validateEnv } = require('./config/env');

async function start() {
  validateEnv();
  await connectDB(process.env.MONGO_URI);

  const port = process.env.PORT || 5001;
  app.listen(port, (error) => {
    if (error) {
      console.error('Server failed to start:', error.message);
      process.exit(1);
    }
    console.log(`Server running on port ${port}`);
  });
}

start().catch((error) => {
  console.error('Server failed to start:', error.message);
  process.exit(1);
});

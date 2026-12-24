// Fills the database in server/.env with demo data.
//   node seed.js           only works on an empty database
//   node seed.js --reset   DELETES all MessWise data first
// Set MANAGER_PASSWORD (at least 12 characters) to give the manager a private one.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const mongoose = require('mongoose');
const { connectDB } = require('./src/config/db');
const { seedDatabase, loginSummary } = require('./src/services/seedService');

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter((arg) => arg !== '--reset');
  if (unknown.length > 0) {
    throw new Error(`Unknown option: ${unknown.join(' ')}`);
  }
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not set in server/.env');
  }

  await connectDB(process.env.MONGO_URI);
  const managerPassword = process.env.MANAGER_PASSWORD;
  const counts = await seedDatabase({ reset: args.includes('--reset'), managerPassword });

  console.table(counts);
  for (const line of loginSummary(Boolean(managerPassword))) {
    console.log(line);
  }
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

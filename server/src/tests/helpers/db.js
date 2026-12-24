// A throwaway MongoDB that lives in memory. The real database is never touched.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let server;

async function startTestDB() {
  server = await MongoMemoryServer.create();
  // The driver loads "os" with import(), which Jest cannot run, so hand it over.
  await mongoose.connect(server.getUri(), { runtimeAdapters: { os: require('os') } });
  // Wait for the unique indexes to be built before any test runs.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

async function clearTestDB() {
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
}

async function stopTestDB() {
  await mongoose.disconnect();
  if (server) await server.stop();
}

module.exports = { startTestDB, clearTestDB, stopTestDB };

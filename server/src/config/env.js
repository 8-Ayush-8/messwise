const REQUIRED = ['MONGO_URI', 'JWT_SECRET'];

// Stops the server at startup if a required setting is missing.
function validateEnv(env = process.env) {
  const missing = REQUIRED.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
}

module.exports = { validateEnv };

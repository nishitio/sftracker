module.exports = {
  // Utilities
  env: require('./lib/env'),
  jwt: require('./lib/jwt'),
  google: {
    credentials: require('./lib/google/credentials'),
    auth: require('./lib/google/auth'),
    drive: require('./lib/google/drive'),
  },
  db: require('./db/store'),
  server: {
    rbac: require('./server/rbac'),
    handlers: {
      upload: require('./server/handlers/upload'),
      stream: require('./server/handlers/stream'),
    },
  },
};

/*
  Environment loader helpers
*/

function getEnv(name, fallback) {
  const v = process.env[name];
  if (v === undefined || v === null || v === '') return fallback;
  return v;
}

function getJsonEnv(name, fallback) {
  const v = process.env[name];
  if (!v) return fallback;
  try {
    return JSON.parse(v);
  } catch (e) {
    throw new Error(`Invalid JSON in env ${name}: ${e.message}`);
  }
}

function getIntEnv(name, fallback) {
  const v = process.env[name];
  if (!v) return fallback;
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return fallback;
  return n;
}

module.exports = {
  getEnv,
  getJsonEnv,
  getIntEnv,
};

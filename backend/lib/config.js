// Settings read from backend/.env. Pure functions so they can be unit-tested.

// The model the code was written against (gemini-2.5-pro-preview-06-05) was a
// dated preview and has been retired, so the model is now a setting.
const DEFAULT_MODEL = 'gemini-3.5-flash';
const DEFAULT_ORIGINS = ['http://localhost:3000'];

function getModelName(env = process.env) {
  const name = (env.GEMINI_MODEL || '').trim();
  return name || DEFAULT_MODEL;
}

// Only these origins may call the API from a browser. Before this, cors()
// allowed every website, so any page could spend the Gemini key.
function getAllowedOrigins(env = process.env) {
  const raw = (env.CORS_ORIGINS || '').trim();
  if (!raw) return DEFAULT_ORIGINS;
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

module.exports = { DEFAULT_MODEL, DEFAULT_ORIGINS, getModelName, getAllowedOrigins };

// Small in-memory cache for Gemini answers that only depend on the user's
// genetic summary. Re-uploading the same DNA file, or reloading the page,
// used to pay for the same highlights and recipe again. Identical requests
// that arrive while one is still running share it. Failures are not cached.
const crypto = require('crypto');

function createResponseCache({ ttlMs = 24 * 60 * 60 * 1000, maxEntries = 500, now = Date.now } = {}) {
  const entries = new Map(); // key -> { at, value }
  const running = new Map(); // key -> Promise

  function keyFor(...parts) {
    return crypto.createHash('sha256').update(parts.join('\u0000')).digest('hex');
  }

  async function getOrCompute(key, compute) {
    const hit = entries.get(key);
    if (hit && now() - hit.at <= ttlMs) return { value: hit.value, cached: true };
    if (hit) entries.delete(key);

    if (running.has(key)) return { value: await running.get(key), cached: true };

    const p = Promise.resolve().then(compute);
    running.set(key, p);
    try {
      const value = await p;
      entries.set(key, { at: now(), value });
      while (entries.size > maxEntries) entries.delete(entries.keys().next().value);
      return { value, cached: false };
    } finally {
      running.delete(key);
    }
  }

  return { keyFor, getOrCompute, size: () => entries.size };
}

/** YYYY-MM-DD in the server's local time, so "of the day" changes at midnight. */
function localDay(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

module.exports = { createResponseCache, localDay };

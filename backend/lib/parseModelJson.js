// Gemini sometimes wraps JSON in ```json fences or adds a sentence around it.
// Pull out the first {...} object and parse it, or throw.
function parseModelJson(text) {
  if (typeof text !== 'string') throw new TypeError('model response is not text');
  const unfenced = text.replace(/```(?:json)?/gi, '').trim();
  const start = unfenced.indexOf('{');
  const end = unfenced.lastIndexOf('}');
  if (start === -1 || end <= start) throw new SyntaxError('no JSON object in model response');
  const value = JSON.parse(unfenced.slice(start, end + 1));
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new SyntaxError('model response is not a JSON object');
  }
  return value;
}

module.exports = { parseModelJson };

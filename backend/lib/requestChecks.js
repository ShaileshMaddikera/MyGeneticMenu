// Request checks for the AI routes. Bad input gets a 400 with a reason
// instead of a TypeError (500) halfway through building a prompt, and the
// sizes are capped so one request can't send a huge prompt to Gemini.

const LIMITS = Object.freeze({
  maxNutrients: 50,
  maxSnpsPerNutrient: 50,
  maxMeaningLength: 500,
  maxMealItems: 50,
  maxItemNameLength: 100,
  // base64 of a ~7.5 MB image; express.json already caps the body at 10 MB.
  maxImageBase64Length: 10_000_000,
});

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** analysisResult: { [nutrient]: [{ meaning: string, ... }] } */
function checkAnalysisResult(value) {
  if (!isPlainObject(value) || Object.keys(value).length === 0) {
    return { ok: false, error: 'Analysis results are required.' };
  }
  const entries = Object.entries(value);
  if (entries.length > LIMITS.maxNutrients) {
    return { ok: false, error: `Too many nutrients (max ${LIMITS.maxNutrients}).` };
  }
  for (const [nutrient, snps] of entries) {
    if (!Array.isArray(snps) || snps.length > LIMITS.maxSnpsPerNutrient) {
      return { ok: false, error: `"${nutrient.slice(0, 50)}" must be a list of at most ${LIMITS.maxSnpsPerNutrient} results.` };
    }
    for (const snp of snps) {
      if (!isPlainObject(snp) || typeof snp.meaning !== 'string' || snp.meaning.length > LIMITS.maxMeaningLength) {
        return { ok: false, error: `Each result under "${nutrient.slice(0, 50)}" needs a text "meaning" of at most ${LIMITS.maxMeaningLength} characters.` };
      }
    }
  }
  return { ok: true };
}

/** mealItems: [{ name: string, ... }] */
function checkMealItems(value) {
  if (!Array.isArray(value) || value.length === 0) {
    return { ok: false, error: 'Meal items are required.' };
  }
  if (value.length > LIMITS.maxMealItems) {
    return { ok: false, error: `Too many meal items (max ${LIMITS.maxMealItems}).` };
  }
  for (const item of value) {
    if (!isPlainObject(item) || typeof item.name !== 'string' || !item.name.trim() || item.name.length > LIMITS.maxItemNameLength) {
      return { ok: false, error: `Each meal item needs a name of at most ${LIMITS.maxItemNameLength} characters.` };
    }
  }
  return { ok: true };
}

function checkImage(image, mimeType) {
  if (typeof image !== 'string' || !image || typeof mimeType !== 'string' || !mimeType) {
    return { ok: false, error: 'Image data and MIME type are required.' };
  }
  if (!IMAGE_TYPES.has(mimeType.toLowerCase())) {
    return { ok: false, error: 'Image must be JPEG, PNG, WebP or HEIC.' };
  }
  if (image.length > LIMITS.maxImageBase64Length) {
    return { ok: false, error: 'Image is too large.' };
  }
  return { ok: true };
}

/** One line per nutrient, trimmed and in a stable order, for prompts and cache keys. */
function buildTraitSummary(analysisResult) {
  return Object.keys(analysisResult)
    .sort()
    .map((nutrient) => `- ${nutrient}: ${analysisResult[nutrient].map((s) => s.meaning.trim()).join(', ')}`)
    .join('\n');
}

module.exports = { LIMITS, checkAnalysisResult, checkMealItems, checkImage, buildTraitSummary };

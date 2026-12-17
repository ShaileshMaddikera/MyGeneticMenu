/**
 * Reading raw DNA files and matching them against NutrientValue.json.
 *
 * Kept free of React so it can be tested with plain Node (see test/).
 *
 * Supported layouts (header lines start with "#"):
 *   23andMe      rsid <tab> chromosome <tab> position <tab> genotype
 *   AncestryDNA  rsid <tab> chromosome <tab> position <tab> allele1 <tab> allele2
 *   MyHeritage   "RSID","CHROMOSOME","POSITION","RESULT"   (quoted CSV)
 *
 * A raw file has ~600,000 rows but the app only looks up a few dozen
 * markers, so the parser walks the text once and keeps just those, instead
 * of splitting the whole file into an array and building a 600k-key object.
 */

const NO_CALL = new Set(['--', '00', '0', '-', '']);
const MARKER_ID = /^(rs|i)\d+$/i;

/** Every rsid the app knows how to interpret. */
export function wantedSnps(nutrientData) {
  const wanted = new Set();
  for (const group of ['Nutrients', 'Conditions', 'Traits']) {
    for (const item of nutrientData?.[group] ?? []) {
      if (item.snp) wanted.add(item.snp);
    }
  }
  return wanted;
}

function splitRow(line) {
  if (line.includes('\t')) return line.split('\t');
  if (line.includes(',')) return line.split(',').map((c) => c.replace(/^"|"$/g, ''));
  return line.trim().split(/\s+/);
}

/**
 * Parse raw DNA text. When `wanted` is given, only those rsids are kept.
 * Returns { snps, rows, format } where rows counts data rows read and format
 * is '23andme', 'ancestrydna', 'myheritage' or 'unknown'.
 */
export function parseGenome(text, wanted) {
  const snps = {};
  let rows = 0;
  let format = 'unknown';
  if (typeof text !== 'string') return { snps, rows, format };

  let start = 0;
  // Skip a UTF-8 byte-order mark.
  if (text.charCodeAt(0) === 0xfeff) start = 1;

  while (start < text.length) {
    let end = text.indexOf('\n', start);
    if (end === -1) end = text.length;
    let line = text.slice(start, end);
    start = end + 1;
    if (line.endsWith('\r')) line = line.slice(0, -1);
    if (line === '' || line.startsWith('#')) continue;

    const cols = splitRow(line);
    const rsid = cols[0]?.trim();
    // Marker ids look like rs123 or i123; this also skips column header rows.
    if (!rsid || !MARKER_ID.test(rsid) || cols.length < 4) continue;
    rows++;

    if (format === 'unknown') {
      if (line.startsWith('"')) format = 'myheritage';
      else if (cols.length >= 5) format = 'ancestrydna';
      else format = '23andme';
    }

    if (wanted && !wanted.has(rsid)) continue;

    const genotype = (cols.length >= 5 ? cols[3] + cols[4] : cols[3]).trim().toUpperCase();
    if (NO_CALL.has(genotype) || genotype.includes('-') || genotype.includes('0')) continue;
    snps[rsid] = genotype;
  }

  return { snps, rows, format };
}

const FLIP = { A: 'T', T: 'A', C: 'G', G: 'C' };

function normalizeGenotype(genotype) {
  if (!genotype) return '';
  return genotype.split('').sort().join('');
}

/**
 * The key in `snpGenotypes` that matches the user's genotype, read on either
 * DNA strand, or null.
 */
export function findMatch(userGenotype, snpGenotypes) {
  const direct = normalizeGenotype(userGenotype);
  for (const geno in snpGenotypes) {
    if (normalizeGenotype(geno) === direct) return geno;
  }
  const flipped = normalizeGenotype(
    userGenotype.split('').map((a) => FLIP[a] ?? a).join('')
  );
  for (const geno in snpGenotypes) {
    if (normalizeGenotype(geno) === flipped) return geno;
  }
  return null;
}

/**
 * Same result shape the app has always used:
 * { [nutrient|condition|trait name]: [{ snp, genotype, meaning }] }
 */
export function analyzeGenome(snps, nutrientData) {
  const results = {};
  const groups = [
    ['Nutrients', 'nutrient'],
    ['Conditions', 'condition'],
    ['Traits', 'trait'],
  ];
  for (const [group, field] of groups) {
    for (const item of nutrientData?.[group] ?? []) {
      const userGenotype = snps[item.snp];
      if (!userGenotype) continue;
      const matched = findMatch(userGenotype, item.genotypes);
      if (!matched) continue;
      const key = item[field] || item.nutrient || item.trait;
      if (!results[key]) results[key] = [];
      results[key].push({
        snp: item.snp,
        genotype: userGenotype,
        meaning: item.genotypes[matched],
      });
    }
  }
  return results;
}

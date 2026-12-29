import { QTLRecord, MetaQTLRecord, EpistaticRecord } from './types'

import { SPECIES } from './species'

export const TRAIT_CATEGORIES = SPECIES.traitCategories

export type TraitCategory = (typeof TRAIT_CATEGORIES)[number]

// Main trait classes (Search "Trait class" filter, Statistics breakdown); every category is in exactly one.
export const TRAIT_MAJOR_CLASSES = Object.keys(SPECIES.traitClasses)

export type TraitMajorClass = string

export const TRAIT_HIERARCHY = SPECIES.traitClasses as Record<TraitMajorClass, TraitCategory[]>

const CATEGORY_TO_MAJOR: Record<string, TraitMajorClass> = {}
;(Object.keys(TRAIT_HIERARCHY) as TraitMajorClass[]).forEach((m) => {
  TRAIT_HIERARCHY[m].forEach((c) => (CATEGORY_TO_MAJOR[c] = m))
})

export function majorClassOf(category: string): TraitMajorClass {
  return CATEGORY_TO_MAJOR[category] ?? 'Others'
}


// Every trait/parameter string in the data resolves to one of these (see
// normalizeTrait). The former single "Abiotic stress" bucket (26,517 QTL +
// 348 MetaQTL) is split into its dominant, individually well-represented
// stresses - Drought (18,610), Heat (4,164), Salt (3,615), Waterlogging
// (369) - plus "Frost tolerance", curated from a single dedicated source
// ("Frost tolerance final_RishiMuni") covering freezing tolerance, winter
// survival, LT50 and cold-acclimation gene expression - so nothing reads as
// an opaque catch-all bucket. "Other" is kept only as the residual for
// genuine data errors (e.g. a row with no trait/parameter text at all).
//
// At 21 categories, some hue closeness between adjacent swatches is
// unavoidable in a single-channel qualitative palette (the dataviz skill's
// own guidance puts ~16 as the practical ceiling for full colourblind-safe
// separation) - every use of these colours is paired with a text label
// (dropdown option, legend chip, category name), so identity never depends
// on colour alone.
export const TRAIT_COLORS = SPECIES.traitColors as Record<TraitCategory, string>

export const CENTROMERE_POSITIONS: Record<string, number> = SPECIES.centromeres

export function centromerePosition(chromosome: string): number {
  return CENTROMERE_POSITIONS[chromosome] ?? 0.5
}

export const CHROMOSOME_LENGTHS: Record<string, number> = SPECIES.lengths

export function chromosomeLength(chromosome: string): number {
  return CHROMOSOME_LENGTHS[chromosome] ?? Math.max(...Object.values(CHROMOSOME_LENGTHS))
}

// One hue per subgenome where the species has named subgenomes (wheat A/B/D); a single hue otherwise.
const SUBGENOME_HUES = [
  'text-[#e8a33d] dark:text-[#8a6220]', 'text-[#4f8fc0] dark:text-[#2f5878]', 'text-[#5fa777] dark:text-[#355e42]',
  'text-[#b07cc6] dark:text-[#6a4a78]',
]
export const GENOME_COLOR_CLASS: Record<string, string> = SPECIES.subgenomes.length
  ? Object.fromEntries(SPECIES.subgenomes.map((g, i) => [g, SUBGENOME_HUES[i % SUBGENOME_HUES.length]]))
  : { '': SUBGENOME_HUES[2] }

export function genomeOf(chromosome: string): string {
  if (!SPECIES.subgenomes.length) return ''
  const g = chromosome.slice(-1)
  return (SPECIES.subgenomes as readonly string[]).includes(g) ? g : ''
}

const CHR_LOOKUP = new Map<string, string>()
SPECIES.chromosomes.forEach((c) => {
  CHR_LOOKUP.set(c.toUpperCase(), c)
  const n = c.match(/(\d+)\s*$/)
  if (n) {
    CHR_LOOKUP.set(String(parseInt(n[1], 10)), c)
    CHR_LOOKUP.set(`CHR${n[1]}`, c)
    CHR_LOOKUP.set(`CHR${parseInt(n[1], 10)}`, c)
  }
})

export function normalizeChromosome(chromosome: string): string | null {
  const raw = (chromosome || '').toUpperCase().replace(/\s+/g, '').trim()
  if (!raw || raw === 'UN' || raw === 'UNKNOWN') return null
  return CHR_LOOKUP.get(raw) ?? null
}

export function normalizeSpecies(s: string): string {
  return s.trim().replace(/\s+/g, ' ')
}

export function chromosomeSortKey(chromosome: string): number {
  const i = (SPECIES.chromosomes as readonly string[]).indexOf(chromosome)
  return i < 0 ? 999 : i
}

export interface ParsedPosition {
  point: number | null
  start: number | null
  end: number | null
}

export function parsePositionInterval(value: string): ParsedPosition {
  const none: ParsedPosition = { point: null, start: null, end: null }
  let v = (value || '').replace(/,/g, '').trim()
  if (!v || v === '-' || v === 'NA' || v === 'N/A') return none

  // The sources write the same position many ways - "99.79Mb", "417502036 bp",
  // "29 cM", "32.7—42.6", "510051474..510054986", "5BL: 528589968",
  // "12.3/3.9-17.3" (peak / confidence interval). Each was unreadable here, so
  // 4,000-odd records with a perfectly good position were reported as having
  // none, and the megabase ones were missing from the physical map. Reduce
  // them to the plain forms handled below; anything genuinely ambiguous
  // ("610/748", "86.1-92.1/162.7-189.7") is still left unparsed, not guessed.
  let scale = 1
  const unit = v.match(/^(.*\d)\s*(mbp|mb|bp|cm)\**$/i)
  if (unit) {
    v = unit[1].trim()
    if (unit[2].toLowerCase().startsWith('mb')) scale = 1e6
  }
  v = v
    .replace(/^[1-7][ABD][LS]?:\s*/i, '')          // "5BL: 528589968"
    .replace(/\*+$/, '')
    .replace(/\s*(?:—|–|−|~|\.\.|\bto\b)\s*/g, '-')
    .trim()
  const peak = v.match(/^(\d+(?:\.\d+)?)\/(?:-|(\d+(?:\.\d+)?-\d+(?:\.\d+)?))?$/)
  if (peak) {
    // Only a peak that lies inside its own interval is "peak / confidence
    // interval". "182/274.5-288.5" is a cM position beside a physical
    // interval - two coordinate systems in one cell - and stays unparsed.
    const [lo, hi] = (peak[2] ?? '').split('-').map(Number)
    if (peak[2] && !(Number(peak[1]) >= Math.min(lo, hi) && Number(peak[1]) <= Math.max(lo, hi))) return none
    v = peak[2] ? `${peak[1]}(${peak[2]})` : peak[1]
  }
  const bare = v.match(/^\((\d+(?:\.\d+)?-\d+(?:\.\d+)?)\)$/)
  if (bare) v = bare[1]

  const parsed = parsePlainPosition(v)
  if (scale === 1 || parsed.point === null) return parsed
  return {
    point: parsed.point * scale,
    start: parsed.start === null ? null : parsed.start * scale,
    end: parsed.end === null ? null : parsed.end * scale,
  }
}

function parsePlainPosition(v: string): ParsedPosition {
  // 46.8(43.5-50.1) or 46.8 (43.5-50.1) - the "(" must actually be present:
  // with it optional, a plain "667717050-670783640" range (no parens at all)
  // also satisfies this pattern via regex backtracking, since \d+ can give
  // up nearly all of its digits to the "point" group and leave just the
  // trailing digit(s) for "start" - e.g. point="66771705", start="0", end=
  // "670783640", corrupting the true start to 0 and making the interval
  // look like it spans from the chromosome origin. Requiring "(" (and its
  // matching ")") makes this pattern match ONLY genuine point+interval
  // strings, so a bare range correctly falls through to the next pattern.
  const paren = v.match(/^(\d+(?:\.\d+)?)\s*\(\s*(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*\)$/)
  if (paren) {
    const start = parseFloat(paren[2])
    const end = parseFloat(paren[3])
    return { point: parseFloat(paren[1]), start: Math.min(start, end), end: Math.max(start, end) }
  }

  // 100-110.9
  const range = v.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/)
  if (range) {
    const start = parseFloat(range[1])
    const end = parseFloat(range[2])
    const mid = (start + end) / 2
    return { point: mid, start: Math.min(start, end), end: Math.max(start, end) }
  }

  // single numeric value
  const single = v.match(/^(\d+(?:\.\d+)?)$/)
  if (single) {
    const point = parseFloat(single[1])
    return { point, start: point, end: point }
  }

  return { point: null, start: null, end: null }
}

// Whole-word substring match - unlike String.includes(), doesn't fire on a
// keyword that merely occurs INSIDE a longer, unrelated word (e.g. "heat"
// inside "wheat", "nue" inside "continue").
function hasWord(haystack: string, word: string): boolean {
  return new RegExp(`\\b${word}\\b`).test(haystack)
}

const has = (c: string, ...words: string[]) => words.some((w) => c.includes(w))

/**
 * The classification rules, in priority order: a record takes the category of
 * the FIRST rule it satisfies. Each rule sees the lower-cased trait (t), the
 * parameter (p), and the two joined (c).
 *
 * THESE RULES DEFINE THE PUBLISHED TRAIT STATISTICS. The curators' trait table
 * (80,641 QTL: Yield 14,728, Drought tolerance 18,430, Heat 4,008, Salt 3,545,
 * Biofortification 7,502, Nutrient use efficiency 6,983, ...) was counted with
 * exactly this rule set, and scripts/audit/trait_overlap.ts checks every
 * category against that table on each data rebuild. A reordering or a new rule
 * moves records between categories and silently changes the published numbers
 * - which is what happened when classification was switched to "trait field
 * first": Yield fell to 9,813, Drought rose to 20,913 and a "Multiple abiotic
 * stress" category appeared that the table does not have.
 *
 * The order matters most for Yield, which is tested first on the parameter: a
 * QTL for grain yield or grain weight is counted as a yield QTL whichever
 * source file it was curated in, including when it was mapped under drought,
 * heat or salt stress.
 */
// Records carry their category in `trait` (assigned by the data pipeline); free-text rules only as a fallback.
export const TRAIT_RULES: [TraitCategory, (c: string, t: string, p: string) => boolean][] = [
  ['Fungal resistance', (c) => has(c, 'fungal', 'fungus', 'rust', 'mildew', 'blight', 'smut', 'bunt', 'anthracnose', 'fusarium', 'puccinia', 'septoria', 'rhizoctonia', 'sclerotinia', 'phytophthora', 'verticillium', 'aspergillus', 'alternaria', 'cercospora', 'magnaporthe', 'blast', 'scab', 'rot', 'damping off', 'downy', 'powdery', 'tan spot', 'net blotch', 'leaf spot', 'ear rot', 'stalk rot', 'head scab', 'wilt', 'mould', 'mold')],
  ['Bacterial resistance', (c) => has(c, 'bacteri', 'xanthomonas', 'pseudomonas', 'erwinia', 'ralstonia', 'leaf streak', 'bacterial blight', 'stewart')],
  ['Viral resistance', (c) => has(c, 'virus', 'viral', 'mosaic', 'streak virus', 'dwarf virus', 'yellow dwarf', 'rhabdovirus', 'potyvirus', 'begomovirus', 'curl virus')],
  ['Nematode resistance', (c) => has(c, 'nematode', 'cyst', 'meloidogyne', 'heterodera', 'pratylenchus', 'root knot')],
  ['Insect resistance', (c) => has(c, 'insect', 'aphid', 'borer', 'weevil', 'midge', 'thrip', 'mite', 'hessian', 'armyworm', 'earworm', 'rootworm', 'greenbug', 'whitefly', 'leafhopper', 'planthopper', 'bollworm', 'stem borer', 'shoot fly', 'bug resistance')],
  ['Parasitic plant resistance', (c) => has(c, 'striga', 'orobanche', 'broomrape', 'parasitic weed', 'witchweed')],
  ['Drought tolerance', (c) => has(c, 'drought', 'water deficit', 'water stress', 'water limited', 'dehydration', 'osmotic')],
  ['Heat tolerance', (c) => has(c, 'heat stress', 'heat tolerance', 'high temperature', 'thermotoleran')],
  ['Cold tolerance', (c) => has(c, 'cold', 'chilling', 'freez', 'frost', 'winter hardi', 'low temperature', 'vernaliz')],
  ['Salt tolerance', (c) => has(c, 'salt', 'salin', 'sodic', 'na+/k+', 'sodium')],
  ['Waterlogging tolerance', (c) => has(c, 'waterlog', 'flood', 'submergence', 'anaerobic', 'hypoxia')],
  ['Nutrient use efficiency', (c) => has(c, 'nitrogen use', 'phosphorus use', 'potassium use', 'nutrient use', 'n use efficiency', 'nitrogen deficien', 'phosphorus deficien', 'low n', 'low p', 'nutrient uptake', 'aluminium', 'aluminum', 'boron tolerance', 'iron deficiency', 'zinc deficiency', 'acid soil', 'toxicity tolerance')],
  ['Lodging resistance', (c) => has(c, 'lodging', 'stalk strength', 'stem strength', 'rind penetrometer', 'stalk crushing', 'stalk bending', 'bending strength', 'breaking force', 'stalk rind')],
  ['Herbicide tolerance', (c) => has(c, 'herbicide', 'imidazolinone', 'glyphosate', 'sulfonylurea', '2,4-d')],
  ['Yield', (c) => has(c, 'yield', 'productivity', 'biomass', 'grain weight', 'kernel weight', 'tgw', 'thousand grain', 'hundred seed', '100-seed', '1000-grain', 'harvest index', 'seed number', 'grain number', 'kernel number', 'panicle number', 'spike number', 'tiller number', 'pod number', 'boll number', 'ear number', 'seeds per', 'grains per', 'kernels per', 'bolls per', 'pods per', 'fruit number', 'lint yield', 'ear row number', 'row number', 'seed density', 'grain density', 'spikes per', 'panicles per', 'seed weight', 'pod weight', 'ear weight', 'grain weight')],
  ['Grain and seed morphology', (c) => has(c, 'grain length', 'grain width', 'grain shape', 'grain size', 'seed size', 'seed shape', 'seed length', 'seed width', 'kernel size', 'kernel length', 'kernel width', 'grain thickness', 'seed coat', 'testa', 'hilum', 'pericarp', 'endosperm', 'kernel row', 'grain appearance', 'chalk', 'seed colour', 'seed color', 'grain colour', 'grain color', 'grain area', 'seed area', 'grain perimeter', 'awn', 'glume', 'hull', 'husk', 'fibre length', 'fiber length', 'fibre strength', 'fiber strength', 'micronaire', 'lint percent')],
  ['Grain quality and composition', (c) => has(c, 'protein content', 'oil content', 'starch', 'amylose', 'amylopectin', 'gluten', 'sedimentation', 'dough', 'hardness', 'milling', 'baking', 'test weight', 'fatty acid', 'oleic', 'linoleic', 'palmitic', 'stearic', 'tocopherol', 'carotenoid', 'anthocyanin', 'phenolic', 'flavonoid', 'tannin', 'phytate', 'beta.glucan', 'fibre content', 'fiber content', 'ash content', 'moisture', 'quality', 'protein', 'oil ', 'sugar', 'sucrose', 'digestib', 'nutritional', 'zinc concentration', 'iron concentration', 'mineral', 'biofortif', 'lysine', 'methionine', 'amino acid', 'aroma', 'cooking', 'eating', 'gelatiniz', 'viscosity')],
  ['Phenology and maturity', (c) => has(c, 'flowering', 'heading', 'anthesis', 'maturity', 'days to', 'silking', 'tasseling', 'tasselling', 'ripening', 'senescence', 'stay green', 'staygreen', 'growth period', 'emergence', 'germination', 'dormancy', 'sprouting', 'photoperiod', 'booting', 'grain filling', 'bolting', 'juvenile', 'life cycle', 'duration')],
  ['Plant morphology', (c) => has(c, 'plant height', 'height', 'ear height', 'internode', 'node count', 'node number', 'leaf length', 'leaf width', 'leaf area', 'leaf angle', 'leaf number', 'leaf shape', 'tassel', 'panicle length', 'spike length', 'ear length', 'ear diameter', 'stem diameter', 'culm', 'branch number', 'tiller', 'architecture', 'erect', 'prostrate', 'plant type', 'canopy', 'stature', 'shoot', 'inflorescence', 'infructescence', 'ear position', 'flag leaf', 'peduncle', 'awnedness', 'cob diameter', 'cob length', 'cob weight', 'cob ', 'nodes per', 'nodes to', 'nodes above', 'node per', 'number of nodes', 'spikelet', 'floret', 'rachis', 'stalk diameter', 'stem length', 'growth habit', 'vigour', 'vigor', 'biomass yield')],
  ['Root traits', (c) => has(c, 'root', 'rooting', 'nodule', 'nodulation', 'rhizo', 'crown root', 'seminal', 'lateral root')],
  ['Physiology', (c) => has(c, 'photosynth', 'chlorophyll', 'spad', 'stomat', 'transpiration', 'water use efficiency', 'carbon isotope', 'osmotic adjustment', 'membrane stability', 'relative water content', 'proline', 'enzyme activity', 'hormone', 'abscisic', 'gibberell', 'respiration', 'nitrogen content', 'canopy temperature')],
  ['Reproductive biology', (c) => has(c, 'sterility', 'fertility', 'pollen', 'anther', 'stigma', 'ovule', 'seed set', 'male sterile', 'restorer', 'shattering', 'threshability', 'apomixis', 'self.incompatib', 'outcross')],
]

function fields(record: { trait?: string; parameter?: string }): [string, string, string] {
  const t = (record.trait || '').toLowerCase().trim()
  const p = (record.parameter || '').toLowerCase().trim()
  return [`${t} ${p}`, t, p]
}

const CATEGORY_SET = new Set<string>(TRAIT_CATEGORIES)

// each distinct wording is classified once
const categoryOf = new Map<string, TraitCategory>()

export function normalizeTrait(record: { trait?: string; parameter?: string }): TraitCategory {
  if (record.trait && CATEGORY_SET.has(record.trait)) return record.trait as TraitCategory
  const key = `${record.trait ?? ''}|${record.parameter ?? ''}`
  const known = categoryOf.get(key)
  if (known) return known
  const [c, t, p] = fields(record)
  let found: TraitCategory = 'Other'
  for (const [category, matches] of TRAIT_RULES) if (matches(c, t, p)) { found = category; break }
  categoryOf.set(key, found)
  return found
}

/**
 * Every category whose rule fires for this record, in priority order, not just
 * the winner. Used by scripts/audit/trait_overlap.ts to report where the
 * categories compete for the same records.
 */
export function matchingCategories(record: { trait?: string; parameter?: string }): TraitCategory[] {
  const [c, t, p] = fields(record)
  const out: TraitCategory[] = []
  for (const [category, matches] of TRAIT_RULES) {
    if (matches(c, t, p) && !out.includes(category)) out.push(category)
  }
  return out
}

// Finer-grained breakdown within the two categories that bundle several
// distinct nutrients under one label, matching the sub-categories of the
// curators' trait table (N / P / K use efficiency; Zn, Fe and Se content vs
// other minerals). The Search page only renders a sub-trait dropdown for a
// category present here.
export const TRAIT_SUBCATEGORIES: Partial<Record<TraitCategory, string[]>> = {}

// Sub-trait within 'Nutrient use efficiency' / 'Biofortification' only - null
// for every other category. Reads the same trait+parameter text as
// normalizeTrait so a record's sub-trait is always consistent with its
// category.
export function normalizeSubTrait(_record: { trait?: string; parameter?: string }): string | null {
  return null
}

// A QTL/MTA is "multi-trait" (pleiotropic) when one locus was reported against
// two or more distinct traits.
//
// The decision is made in convert_datasets.py and shipped in the data, not
// recomputed here, because it needs whole-dataset context that a single record
// cannot supply. Two corrections it applies that a naive "parameter contains a
// comma" test misses:
//
//   * trait x environment combinations collapse to one trait ("Grain
//     yield_M_17, Grain yield_S_18" is one trait in two environments); and
//   * a long parameter string repeated across many rows of one source is the
//     list of traits that STUDY phenotyped, pasted onto every marker row -
//     not a claim that each marker affects all of them. In the wheat data that
//     single artefact accounted for 457 of 1,651 supposed pleiotropic records.
export function multiTraitList(record: Pick<QTLRecord, 'parameter'>): string[] {
  return (record.parameter || '')
    .split(/[,&]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function isMultiTraitQTL(record: Pick<QTLRecord, 'parameter' | 'multi_trait'>): boolean {
  return String((record as QTLRecord).multi_trait ?? '').toLowerCase() === 'yes'
}

/** Distinct locus x study key - the same locus reported for several traits is
 *  several records but ONE locus, which is what a "how many QTL" headline
 *  should reflect. */
export function locusKey(r: QTLRecord): string {
  return [r.qtl_name, r.associated_markers, r.chromosome, r.position_interval, r.doi].join('|')
}

export interface QTLItem {
  id: string
  type: 'qtl'
  chromosome: string
  point: number
  trait: TraitCategory
  name: string
  raw: QTLRecord
}

export interface MetaQTLItem {
  id: string
  type: 'metaqtl'
  chromosome: string
  point: number
  start: number
  end: number
  trait: TraitCategory
  name: string
  raw: MetaQTLRecord
}

export type MapItem = QTLItem | MetaQTLItem

// Per repo convention (see convert_datasets.py / scripts/metaqtl_circos_figure.R),
// a parsed position is treated as physical bp when any of its numbers is >=1000,
// otherwise it's a genetic-distance (cM) value from a linkage map. cM and bp
// don't scale linearly along a chromosome (recombination rate varies sharply
// near telomeres vs. centromeres), so a proportional cM->bp guess would give a
// false sense of physical precision. Physical-coordinate views (Circos,
// ideogram/karyotype) only plot records with a genuine physical position;
// cM-only records are excluded from those views rather than estimated onto
// the physical axis.
export function isPhysicalPosition(pos: ParsedPosition): boolean {
  return [pos.point, pos.start, pos.end].some((v) => v !== null && v >= 1000)
}

/**
 * Physical (bp) position of a QTL on its chromosome, or null if it has none.
 *
 * The position field is used when it is physical. Otherwise a coordinate
 * written into the marker name itself ("chr3B_559428575") is used - the same
 * rule the epistatic links already follow. A cM-only record returns null.
 */
export function qtlPhysicalPoint(r: QTLRecord, chr: string): number | null {
  const pos = parsePositionInterval(r.position_interval || '')
  if (pos.point !== null && isPhysicalPosition(pos)) return pos.point
  return markerPosition(r.associated_markers || '', chr)
}

export function prepareItems(qtl: QTLRecord[], metaqtl: MetaQTLRecord[]): MapItem[] {
  const items: MapItem[] = []

  qtl.forEach((r) => {
    const chr = normalizeChromosome(r.chromosome)
    if (!chr) return
    const point = qtlPhysicalPoint(r, chr)
    if (point === null) return
    items.push({
      id: r.id,
      type: 'qtl',
      chromosome: chr,
      point: Math.min(point, chromosomeLength(chr)),
      trait: normalizeTrait(r),
      name: r.qtl_name || r.id,
      raw: r,
    })
  })

  metaqtl.forEach((r) => {
    const chr = normalizeChromosome(r.chromosome)
    const pos = parsePositionInterval(r.position_interval || '')
    if (!chr || pos.point === null || !isPhysicalPosition(pos)) return
    const len = chromosomeLength(chr)
    const point = Math.min(pos.point, len)
    items.push({
      id: r.id,
      type: 'metaqtl',
      chromosome: chr,
      point,
      start: pos.start !== null ? Math.min(pos.start, len) : point,
      end: pos.end !== null ? Math.min(pos.end, len) : point,
      trait: normalizeTrait(r),
      name: r.mqtl_name || r.id,
      raw: r,
    })
  })

  return items
}

export interface EpistaticLink {
  id: string
  chromosome1: string
  point1: number
  chromosome2: string
  point2: number
  trait: TraitCategory
  name: string
  raw: EpistaticRecord
}

/**
 * Extract a physical bp coordinate from marker names such as
 * "chr3B_559428575" or "chr3B_559428575/chr3B_628777199".
 * When the marker describes an interval, the midpoint is returned.
 * Only coordinates on the requested chromosome are considered.
 */
export function markerPosition(marker: string, chromosome: string): number | null {
  if (!marker) return null
  const re = /chr([1-7][ABD])[_-](\d+)/gi
  const coords: number[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(marker)) !== null) {
    if (m[1].toUpperCase() === chromosome.toUpperCase()) {
      coords.push(parseInt(m[2], 10))
    }
  }
  if (coords.length === 0) return null
  return (Math.min(...coords) + Math.max(...coords)) / 2
}

/**
 * Convert epistatic QTL pairs into normalized links between two genomic points.
 *
 * The curated epistatic sheet frequently leaves position_interval2 blank while
 * still recording physical coordinates inside the marker names, so marker-derived
 * bp positions are preferred and position_interval is used as the fallback. A
 * pair is only plotted when BOTH loci resolve to a genuine physical (bp)
 * position; a cM-only fallback is not proportionally guessed onto the
 * physical axis (see isPhysicalPosition above) - such pairs are dropped here
 * rather than shown at a fabricated position.
 */
export function prepareEpistaticLinks(epistatic: EpistaticRecord[]): EpistaticLink[] {
  const resolve = (chr: string, marker?: string, interval?: string): number | null => {
    const fromMarker = markerPosition(marker || '', chr)
    if (fromMarker !== null) return fromMarker
    const point = parsePositionInterval(interval || '').point
    return point !== null && point >= 1000 ? point : null
  }

  const links: EpistaticLink[] = []
  epistatic.forEach((r) => {
    const chr1 = normalizeChromosome(r.chromosome1)
    const chr2 = normalizeChromosome(r.chromosome2)
    if (!chr1 || !chr2) return
    const p1 = resolve(chr1, r.markers1, r.position_interval1)
    const p2 = resolve(chr2, r.markers2, r.position_interval2)
    if (p1 === null || p2 === null) return
    links.push({
      id: r.id,
      chromosome1: chr1,
      point1: Math.min(p1, chromosomeLength(chr1)),
      chromosome2: chr2,
      point2: Math.min(p2, chromosomeLength(chr2)),
      trait: normalizeTrait(r as unknown as QTLRecord),
      name: [r.qtl1, r.qtl2].filter(Boolean).join(' × ') || r.id,
      raw: r,
    })
  })
  return links
}

export function chromosomeRanges(items: MapItem[]): Map<string, { min: number; max: number }> {
  const ranges = new Map<string, { min: number; max: number }>()
  items.forEach((item) => {
    const p = item.type === 'metaqtl' ? item.end : item.point
    if (!ranges.has(item.chromosome)) {
      ranges.set(item.chromosome, { min: p, max: p })
    } else {
      const r = ranges.get(item.chromosome)!
      r.min = Math.min(r.min, item.type === 'metaqtl' ? item.start : item.point)
      r.max = Math.max(r.max, p)
    }
  })
  return ranges
}

export function sortedChromosomes(items: MapItem[]): string[] {
  const ranges = chromosomeRanges(items)
  const chromosomes = Array.from(ranges.keys())
  return chromosomes.sort((a, b) => chromosomeSortKey(a) - chromosomeSortKey(b))
}

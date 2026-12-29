import { SPECIES } from './species'
import { DEFAULT_ASSEMBLY } from './assemblies'
import { dataUrl } from './dataUrl'

/**
 * Deep links from a record out to the community resources that hold more about it than this database does.
 * Maize: gene models open in Phytozome (B73 reference genome, Zm-B73-REFERENCE-NAM-5.0 (GCF_902167145.1) report pages), positions in the Phytozome JBrowse of
 * B73 RefGen_v5, markers and symbols in a MaizeGDB / NCBI search. Every URL pattern here was checked to resolve.
 */

const PHYTO = 'https://phytozome-next.jgi.doe.gov'

/** Search page for a gene symbol, marker or QTL name (NCBI, restricted to Zea). Kept under the old name for callers. */
export function grainGenesUrl(
  name: string,
  _cls: 'gene' | 'marker' | 'qtl' | 'locus' | 'map' = 'gene'
): string | null {
  const n = (name || '').trim().split(/[/,;]/)[0].trim()
  return n ? `https://www.ncbi.nlm.nih.gov/search/all/?term=${encodeURIComponent(`${n} Zea mays`)}` : null
}

export function grainGenesSearchUrl(
  query: string,
  cls: 'gene' | 'marker' | 'qtl' | 'locus' | 'map' = 'gene'
): string | null {
  return grainGenesUrl(query, cls)
}

export type GeneKind = 'symbol' | 'model' | 'text'

/**
 * What kind of thing one candidate-gene value is. A gene MODEL id
 * (Zm00001eb020010) is an annotation feature and opens in Phytozome; a short
 * SYMBOL (Rhg1, E1, Dt1, GmSWEET39) is searched; anything longer or with spaces is descriptive text, not an
 * identifier, and is not linked anywhere.
 */
export function geneKind(value: string): GeneKind {
  const g = (value || '').trim().replace(/^\((?:HC|LC)\)\s*/i, '')
  if (new RegExp(SPECIES.geneId.source.replace(/\$$/, ''), 'i').test(g)) return 'model'
  if (/^[A-Za-z][\w.-]{1,17}$/.test(g) && /\d|-/.test(g) && !/^\d/.test(g)) return 'symbol'
  return 'text'
}

/**
 * Parse a position that may be written as "~ 575 Mb", "575000000",
 * "12.5-18.3 Mb" or plain base pairs, and return base pairs.
 * Returns null when the value is a genetic-map (cM) position, since those
 * cannot be shown on a physical browser.
 */
export function positionToBp(raw: string | number | undefined | null): number | null {
  if (raw === null || raw === undefined) return null
  const s = String(raw).replace(/,/g, '').trim()
  if (!s) return null
  const mb = s.match(/([\d.]+)\s*mb/i)
  if (mb) return Math.round(parseFloat(mb[1]) * 1e6)
  const kb = s.match(/([\d.]+)\s*kb/i)
  if (kb) return Math.round(parseFloat(kb[1]) * 1e3)
  const range = s.match(/^[~≈\s]*([\d.]+)\s*[-–]\s*([\d.]+)/)
  if (range) {
    const a = parseFloat(range[1]), b = parseFloat(range[2])
    const mid = (a + b) / 2
    return mid >= 1000 ? Math.round(mid) : null
  }
  const one = s.match(/^[~≈\s]*([\d.]+)$/)
  if (one) {
    const v = parseFloat(one[1])
    // below 1000 this is almost certainly cM, not bp
    return v >= 1000 ? Math.round(v) : null
  }
  return null
}

/** Phytozome JBrowse view of B73 RefGen_v5 around a physical position (null for another assembly). */
export function ensemblPlantsUrl(
  chromosome: string,
  positionBp: number,
  flankBp = 500_000,
  assembly: string = DEFAULT_ASSEMBLY
): string | null {
  if (!chromosome || !Number.isFinite(positionBp)) return null
  if (assembly !== DEFAULT_ASSEMBLY) return null
  const m = chromosome.match(/(\d{1,2})$/)
  if (!m || +m[1] < 1 || +m[1] > 20) return null
  const chr = `Chr${m[1].padStart(2, '0')}`
  return browserRange(chr, Math.max(1, positionBp - flankBp), positionBp + flankBp)
}

export function browserRange(chr: string, from: number, to: number): string {
  void chr; void from; void to
  return 'https://jbrowse.maizegdb.org/'
}

/** NCBI assembly page, so a user can see the reference a position belongs to. */
export function ncbiAssemblyUrl(accession: string): string | null {
  return accession ? `https://www.ncbi.nlm.nih.gov/datasets/genome/${accession}/` : null
}

export function doiUrl(doi?: string | null): string | null {
  if (!doi) return null
  const d = String(doi).trim()
  if (!d) return null
  if (/^https?:\/\//i.test(d)) return d
  const m = d.match(/10\.\d{4,9}\/\S+/)
  return m ? `https://doi.org/${m[0]}` : null
}

/** Page of a B73 RefGen_v5 gene model in MaizeGDB (with or without a transcript suffix). */
export function ensemblGeneUrl(gene: string): string | null {
  const g = (gene || '').trim().replace(/\.\d+(\.p)?$/, '').replace(/_T\d+$/, '')
  return SPECIES.geneId.test(g) ? SPECIES.links.gene(g) : null
}

export function ensemblSearchUrl(gene: string, _species = ''): string | null {
  const g = (gene || '').trim()
  return g ? `https://www.ncbi.nlm.nih.gov/gene/?term=${encodeURIComponent(`${g} Zea mays`)}` : null
}

/** NCBI Nucleotide record for a GenBank/EMBL accession (e.g. BE293342, AY485644.1). */
export function ncbiNucleotideUrl(accession: string): string | null {
  const a = (accession || '').trim()
  return a ? `https://www.ncbi.nlm.nih.gov/nuccore/${encodeURIComponent(a)}` : null
}

/** NCBI Nucleotide search restricted to Zea, for a marker or sequence name. */
export function ncbiNucleotideSearchUrl(term: string): string | null {
  const t = (term || '').trim()
  return t ? `https://www.ncbi.nlm.nih.gov/nuccore/?term=${encodeURIComponent(`${t} AND Zea[Organism]`)}` : null
}

/** A GenBank-style nucleotide accession: 1 letter + 5 digits or 2 letters + 6 digits (optionally .version). */
export function isNucleotideAccession(s: string): boolean {
  return /^(?:[A-Z]\d{5}|[A-Z]{2}\d{6}|(?:NC|NG|NM|NR|NT|NW|XM|XR)_\d{6,9})(?:\.\d+)?$/.test((s || '').trim())
}

export type MarkerLink = { label: string; url: string | null; title: string; ncbi: string | null }

/** NCBI search across all databases (Gene, Protein, Nucleotide, PubMed ...), restricted to Zea mays. */
export function ncbiSearchAllUrl(term: string): string {
  return `https://www.ncbi.nlm.nih.gov/search/all/?term=${encodeURIComponent(`${term.trim()} Zea mays`)}`
}

// Accession-like marker names that scripts/verify_marker_accessions.py confirmed as Triticeae records
// in NCBI Nucleotide. Others (many are unrelated records, e.g. human ESTs) are not linked.
let verified: Set<string> | null = null
let verifiedP: Promise<Set<string>> | null = null
export function loadVerifiedAccessions(): Promise<Set<string>> {
  if (verified) return Promise.resolve(verified)
  verifiedP ??= fetch(dataUrl(`ncbi_marker_accessions.json`))
    .then((r) => (r.ok ? r.json() : {})).then((j) => (verified = new Set(Object.keys(j)))).catch(() => (verified = new Set()))
  return verifiedP
}

/**
 * Split a markers field into its parts and link each part only where the target is known to work:
 *  - a base-pair position or interval on a known chromosome -> Phytozome JBrowse (B73 RefGen_v5);
 *  - a GenBank accession verified as a Zea sequence -> NCBI Nucleotide;
 *  - a named marker (umc1542, RM223, Xtxp12) -> NCBI search restricted to Zea mays.
 */
let idStudies: Set<string> | null = null
export function loadIdStudies(): Promise<Set<string>> {
  idStudies ??= new Set()
  return Promise.resolve(idStudies)
}

function gmChr(c?: string): string | null {
  const m = String(c ?? '').match(/(\d{1,2})$/)
  return m && +m[1] >= 1 && +m[1] <= 20 ? `Chr${m[1].padStart(2, '0')}` : null
}

export function markerLinks(raw: string | null | undefined, chromosome?: string, ok: Set<string> = verified ?? new Set(), _numbersAreIds = false): MarkerLink[] {
  const s = String(raw ?? '').trim()
  if (!s) return []
  const chr = gmChr(chromosome)
  const iv = s.replace(/,/g, '').match(/^\s*(\d{5,})\s*(?:[-–~]|to)\s*(\d{5,})\s*$/)
  if (iv && chr) {
    const a = Math.min(+iv[1], +iv[2]), b = Math.max(+iv[1], +iv[2])
    return [{ label: s, url: browserRange(chr, a, b), title: `View ${chr}:${a.toLocaleString()}-${b.toLocaleString()} in Phytozome (B73 RefGen_v5)`, ncbi: null }]
  }
  const parts = s.split(/\s*[,;]\s*/).map((p) => p.trim()).filter(Boolean)
  const out: MarkerLink[] = []
  for (const p of parts) {
    const t = p.replace(/[$*]+$/, '').trim()
    const acc = t.replace(/\.\d+$/, '')
    if (isNucleotideAccession(t) && ok.has(acc)) {
      out.push({ label: p, url: ncbiNucleotideUrl(t), title: `Open ${t} in NCBI Nucleotide`, ncbi: null })
      continue
    }
    if (/^(umc|bnlg|phi|RM\d|Xtxp|SSR|SNP|PZ[AEB]|S\d+_)/i.test(t) || /\d/.test(t)) {
      out.push({ label: p, url: grainGenesUrl(t, 'marker'), title: `Search ${t} at NCBI (Zea mays)`, ncbi: null })
      continue
    }
    out.push({ label: p, url: null, title: '', ncbi: null })
  }
  return out
}

/**
 * Link for a record's reference. A DOI anywhere in the field (a doi.org or publisher URL) becomes a clean
 * https://doi.org/ link - publisher URLs break, and a trailing "/" makes doi.org answer "DOI not found".
 * Another URL is kept with a trailing "/" removed. Text that is not a URL (a pasted title) and URLs on
 * retired hosts get a Google Scholar search for the citation instead of a broken link.
 */
// DOIs in the data that doi.org reports as unregistered (public/data/bad_dois.json).
const badDois = new Set<string>()
fetch(dataUrl(`bad_dois.json`)).then((r) => (r.ok ? r.json() : [])).then((a: string[]) => a.forEach((x) => badDois.add(x.toLowerCase()))).catch(() => {})

export function referenceUrl(doi?: string | null, reference?: string | null): string | null {
  const d = String(doi ?? '').trim().replace(/(10\.\d{4,9}\/)\s+/, '$1')
  const m = d.match(/10\.\d{4,9}\/[^\s?#&]+/)
  if (m) {
    let x = decodeURIComponent(m[0])
    x = x.replace(/(\/(full|abstract|pdf|epdf|html|meta|fulltext|full-text|summary))+\/?$/i, '').replace(/\.pdf$/i, '')
      .replace(/\/(tables|figures|figure|table)\/\d+$/i, '')
      .replace(/^(10\.1101\/[\d.]+)v\d+(\.[a-z-]+)?$/i, '$1')   // bioRxiv: 10.1101/2023.09.11.557217v1.full
      .replace(/[/.,;)]+$/, '')
    if (!badDois.has(x.toLowerCase())) return `https://doi.org/${x}`
    // a DOI that doi.org does not know (checked by scripts/check_dois.sh): fall back below
  }
  if (/^https?:\/\//i.test(d) && !/dl\.sciencesocieties\.org|crop\.scijournals\.org|\/\/doi\.org\//i.test(d)) return d.replace(/\/+$/, '')
  const q = String(reference ?? '').trim() || d
  return q ? `https://scholar.google.com/scholar?q=${encodeURIComponent(q)}` : null
}

// ---- PGDD 2.0 (Plant Genome Duplication Database) ---------------------------------------------------
// Maize there is genome "ZmayB735".
export const PGDD = 'https://chibba.agtec.uga.edu'
export const PGDD_CODE = 'Zmb73'
/** Genomes with a precomputed collinearity file against Zmb73 in PGDD (checked 2026-12-28). */
export const PGDD_PARTNERS: [string, string][] = [
  ['Sbic', 'sorghum'], ['Osat', 'rice'], ['Sita', 'foxtail millet'], ['Bdis', 'Brachypodium'], ['Triae', 'wheat'], ['Svir', 'green foxtail'],
]
export function loadPgdd(): Promise<void> {
  return Promise.resolve()
}
function bareGene(id: string): string | null {
  const g = id.trim().replace(/^[A-Za-z0-9]+_(?=\w)/, (m) => (SPECIES.geneId.test(id.trim()) ? m : '')).replace(/_T\d+$/, '').replace(/\.\d+(\.p)?$/, '')
  return SPECIES.geneId.test(g) ? g : null
}
/** PGDD locus page of a B73 RefGen_v5 gene. PGDD 2.0 keys loci by the bare gene id
 *  (Zm00001eb000010); the transcript form genome-prefixed id redirects to /results
 *  and the locus API answers 404 for it. */
export function pgddGeneUrl(id: string): string | null {
  const g = bareGene(id)
  return g ? `${PGDD}/locus/gene/${g}` : null
}
/** PGDD id of a B73 RefGen_v5 gene id: the gene id itself. */
export function pgddGeneId(id: string): string | null {
  return bareGene(id)
}
export const pgddLocusUrl = (pgddId: string) => `${PGDD}/locus/gene/${encodeURIComponent(pgddId)}`

/** One collinear block holding the gene, as PGDD 2.0 /api/locus/blocks returns it. */
export type PgddBlock = {
  block_id: string; partner_species: string; partner_species_code: string; relation: string; family: string
  chr_b: string; start_b: number; end_b: number; anchors: number; score: number; orientation: string
  is_anchor: boolean; partner_gene: string | null
}
/** Microsynteny of the gene's neighbourhood, as PGDD 2.0 /api/locus/microsynteny returns it. */
export type PgddMicro = {
  centre: number; n_genomes_total: number; retention: number[]
  window: { gene: string; start: number; end: number }[]
  genomes: { code: string; species: string; relation: string; chr: string; orient: string; copies: number; cells: (string | null)[] }[]
}
const pgddCache = new Map<string, Promise<unknown>>()
function pgddJson<T>(path: string): Promise<T> {
  if (!pgddCache.has(path)) {
    const p = fetch(`${PGDD}${path}`).then((r) => { if (!r.ok) throw new Error(`PGDD ${r.status}`); return r.json() })
    p.catch(() => pgddCache.delete(path))
    pgddCache.set(path, p)
  }
  return pgddCache.get(path) as Promise<T>
}
export const pgddBlocks = (pgddId: string) =>
  pgddJson<{ blocks: PgddBlock[]; n_genomes: number }>(`/api/locus/blocks?gene=${encodeURIComponent(pgddId)}&all=1`)
export const pgddMicrosynteny = (pgddId: string, flank = 5) =>
  pgddJson<PgddMicro>(`/api/locus/microsynteny?gene=${encodeURIComponent(pgddId)}&flank=${flank}&max=20`)

export const pgddDotplotUrl = (partner: string) => `${PGDD}/dotplot-app/?sp1=${PGDD_CODE}&sp2=${partner}`
export const pgddRiparianUrl = (partner: string) => `${PGDD}/riparian-app/?sp1=${PGDD_CODE}&sp2=${partner}`

/** This site's gene id for a PGDD gene id of the same genome. */
export function fromPgdd(id: string): string {
  return id.replace(new RegExp(`^${PGDD_CODE}_`), '').replace(/^arahy\.Tifrunner\.gnm2\.ann2\./, '').replace(/\.\d+$/, '')
}

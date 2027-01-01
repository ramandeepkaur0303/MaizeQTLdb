import { ASSEMBLIES, DEFAULT_ASSEMBLY } from './assemblies'
import { dataUrl } from './dataUrl'
import { SPECIES } from './species'

/**
 * Gene expression across tissues, B73 RefGen_v5 gene models: 92 tissue x stage groups from
 * EMBL-EBI Expression Atlas E-MTAB-4342 (Stelpflug et al. 2016, 270 RNA-seq assays of B73).
 * One file per chromosome is fetched only when a view needs it. `grainPref` / `n_grain_preferential`
 * hold the tissue-preferential call (field names shared with WheatQTLdb).
 */

export type ExprMeta = {
  tissues: string[]
  tissue_group: string[]
  groups: string[]
  samples_per_tissue: number[]
  n_samples: number
  n_genes: number
  n_expressed: number
  n_grain_preferential: number
  assembly: string
  source: string
  doi: string
  accession?: string
  project: string
}

export type GeneExpr = {
  id: string
  chr: string
  start: number
  end: number
  strand: string
  /** Tissue specificity 0-1 (null when not expressed anywhere). */
  tau: number | null
  /** Tissue group with the highest mean TPM, or null when max TPM < 1. */
  peak: string | null
  grainPref: boolean
  tpm: number[]
  max: number
}

type Row = [string, number, number, string, number, number, number, ...number[]]

const cache = new Map<string, Promise<unknown>>()
function getJSON<T>(name: string): Promise<T> {
  if (!cache.has(name)) {
    const p = fetch(dataUrl(`expression/${name}`)).then((r) => {
      if (!r.ok) throw new Error(`Could not load expression data (${name}, HTTP ${r.status})`)
      return r.json()
    })
    p.catch(() => cache.delete(name))
    cache.set(name, p)
  }
  return cache.get(name) as Promise<T>
}

export const exprMeta = () => getJSON<ExprMeta>('meta.json')

// The chromosomes this site's own species has, in the spelling its data files use. This was once
// a hard-coded maize list, which every ported site then showed as its own.
export const CHROMOSOMES = SPECIES.chromosomes.map(String)

/**
 * The spelling the expression files are named by. The rest of the site calls maize chromosomes
 * "1" to "10" (SPECIES.chromosomes, the QTL tables, the landscape), while the expression and
 * annotation files are written "Chr01" to "Chr10". Without this the gene views asked for
 * 1.json and got a 404, so every chromosome-driven view came up empty.
 */
export const chromFile = (chr: string) =>
  /^\d+$/.test(String(chr)) ? `Chr${String(chr).padStart(2, '0')}` : String(chr)

export async function genesOn(chr: string): Promise<GeneExpr[]> {
  const [rows, meta] = await Promise.all([getJSON<Row[]>(`${chromFile(chr)}.json`), exprMeta()])
  return rows.map(([id, start, end, strand, tau, peak, gp, ...tpm]) => ({
    id, chr, start, end, strand,
    tau: tau < 0 ? null : tau / 100,
    peak: peak < 0 ? null : meta.groups[peak],
    grainPref: gp === 1,
    tpm,
    max: tpm.length ? Math.max(...tpm) : 0,
  }))
}

/** Genes whose midpoint lies in [start, end). */
export async function genesIn(chr: string, start: number, end: number): Promise<GeneExpr[]> {
  const genes = await genesOn(chr)
  return genes.filter((g) => { const mid = (g.start + g.end) / 2; return mid >= start && mid < end })
}

/** Chromosome encoded in a B73 RefGen_v5 gene id: Zm00001eb020010 -> 5. */
export function chrOfGene(id: string): string | null {
  // a maize v5 id carries no chromosome, so the caller searches them all
  return null
}

const CURRENT_ID = /^Zm00001eb\d{6}/i
const OLDER_ID = /^(GRMZM\w*\d{4,}|Zm00001d\d{6}|A[CFY]\d{6}\.\d+_FG[PT]?\d+)/i
/** True for a gene name the gene card can look up: a current id, or an older one with a conversion table. */
export const hasGeneCard = (id: string) => CURRENT_ID.test(id.trim()) || OLDER_ID.test(id.trim())

type GeneIds = { ids: Record<string, string>; symbols: Record<string, string> }
/** Older gene names and symbols -> current gene model (parity/build_gene_ids.py). */
const geneIds = () => getJSON<GeneIds>('gene_ids.json')
const loose = (id: string) => id.replace(/_(T|P)\d+$/i, '').replace(/_FG[PT]/i, '_FG').replace(/(\d{5})\.\d+$/, '$1')

/** The current gene model of an older gene name, or null. */
export async function currentId(name: string): Promise<string | null> {
  const n = name.trim()
  if (CURRENT_ID.test(n)) return n
  const t = await geneIds().catch(() => null)
  return (t && (t.ids[n] ?? t.ids[loose(n)])) || null
}

export type GeneHit = { query: string; gene: GeneExpr | null; note?: string }

/** Look up B73 RefGen_v5 gene ids (Zm00001eb020010, with or without a transcript suffix or the .B73 reference genome, Zm-B73-REFERENCE-NAM-5.0 (GCF_902167145.1) tag). */
export async function findGenes(ids: string[]): Promise<GeneHit[]> {
  const out: GeneHit[] = []
  for (const raw of ids) {
    let q = raw.trim().replace(/_T\d+$/, '').replace(/\.\d+(\.p)?$/, '')
    let from: string | null = null
    if (!CURRENT_ID.test(q)) {
      const t = await geneIds().catch(() => null)
      const name = raw.trim()
      const to = t && (t.ids[name] ?? t.ids[loose(name)] ?? t.symbols[name.toUpperCase()])
      if (to) { from = name; q = to }
    }
    const chr = chrOfGene(q)
    const chrs = chr ? [chr] : Array.from({ length: 10 }, (_v, i) => `Chr${String(i + 1).padStart(2, '0')}`)
    let g: GeneExpr | null = null
    for (const ch of chrs) {
      const genes = await genesOn(ch)
      const hit = genes.find((x) => x.id.toLowerCase() === q.toLowerCase())
      if (hit) { g = hit; break }
    }
    out.push({ query: raw, gene: g, note: !g ? 'no gene with this id in the B73 RefGen_v5 expression atlas' : from ? `converted from ${from}` : undefined })
  }
  return out
}

export type Region = { chr: string; start: number; end: number }

export const MAX_REGION_BP = 30_000_000
const lengthOf = (chr: string) => ASSEMBLIES[DEFAULT_ASSEMBLY]?.lengths[String(+chr.replace(/^\D+/, ''))] ?? Infinity

/** "5:3600000-4800000", "Gm5:3.6-4.8 Mb", "chr05 3.6 Mb". */
export function parseRegion(text: string): Region | null {
  const s = text.replace(/,/g, '').trim()
  const m = s.match(/^(?:chr)?\s*(\d{1,2})\s*[: ]\s*([\d.]+)\s*(?:[-–]\s*([\d.]+))?\s*(mb|kb|bp)?$/i)
  if (!m || +m[1] < 1 || +m[1] > 10) return null
  const unit = (m[4] || '').toLowerCase()
  const f = unit === 'mb' ? 1e6 : unit === 'kb' ? 1e3 : 1
  const a = parseFloat(m[2]) * f
  const b = m[3] ? parseFloat(m[3]) * f : a
  return { chr: `Chr${m[1].padStart(2, '0')}`, start: Math.max(0, Math.round(Math.min(a, b))), end: Math.round(Math.max(a, b)) }
}

/**
 * The physical interval of a QTL / MetaQTL record, if it has one: a base-pair
 * interval (or Mb interval) in the position field, else in the markers field.
 * A single position is widened to +/- 1 Mb. Positions past the end of the
 * chromosome on B73 RefGen_v5 are rejected, as are intervals wider than 30 Mb
 * (too wide to point to genes). Returns null for cM positions.
 */
export function recordRegion(chromosome?: string, ...fields: (string | undefined)[]): Region | null {
  const cm = String(chromosome ?? '').match(/(\d{1,2})\s*$/)
  if (!cm || +cm[1] < 1 || +cm[1] > 20) return null
  const chr = `Chr${cm[1].padStart(2, '0')}`
  for (const raw of fields) {
    const s = String(raw ?? '').replace(/,/g, '').trim()
    if (!s) continue
    let a: number | null = null, b: number | null = null
    const mb = s.match(/^[~≈\s]*([\d.]+)\s*(?:[-–]\s*([\d.]+))?\s*mb$/i)
    const bp = s.match(/^[~≈\s]*(\d{5,})\s*(?:[-–~]\s*(\d{5,}))?\s*(?:bp)?$/i)
    if (mb) { a = parseFloat(mb[1]) * 1e6; b = mb[2] ? parseFloat(mb[2]) * 1e6 : null }
    else if (bp) { a = +bp[1]; b = bp[2] ? +bp[2] : null }
    if (a === null) continue
    let start = b === null ? a - 1e6 : Math.min(a, b)
    let end = b === null ? a + 1e6 : Math.max(a, b)
    if (Math.max(a, b ?? a) > lengthOf(chr)) return null
    if (end - start > MAX_REGION_BP) return null
    start = Math.max(0, Math.round(start)); end = Math.round(end)
    return { chr, start, end }
  }
  return null
}

export const regionText = (r: Region) => `${r.chr}:${r.start}-${r.end}`

/** A reported candidate gene: [trait, QTL name, reference, doi, candidate-gene id, matched from v1.0 id 0/1]. */
export type CandidateEntry = [string, string, string, string, string, number]
export type CandidateIndex = { genes: Record<string, CandidateEntry[]>; summary: Record<string, number> }

export const candidateIndex = () => getJSON<CandidateIndex>('candidates.json')

/** Every candidate gene (optionally of one trait) with its expression. */
export async function candidateGenes(trait?: string): Promise<GeneExpr[]> {
  const idx = await candidateIndex()
  const ids = Object.entries(idx.genes)
    .filter(([, es]) => !trait || es.some((e) => e[0].split(/;\s*/).includes(trait)))
    .map(([id]) => id)
  // A B73 RefGen_v5 id carries no chromosome, so chrOfGene returns null here and every
  // chromosome has to be read. Grouping by chromosome first (as the soybean original did)
  // left this list empty on maize.
  const byChr = new Map<string, Set<string>>()
  const unplaced = new Set<string>()
  ids.forEach((id) => {
    const c = chrOfGene(id)
    if (c) { if (!byChr.has(c)) byChr.set(c, new Set()); byChr.get(c)!.add(id) }
    else unplaced.add(id)
  })
  if (unplaced.size) CHROMOSOMES.forEach((c) => {
    if (!byChr.has(c)) byChr.set(c, new Set())
    unplaced.forEach((id) => byChr.get(c)!.add(id))
  })
  const parts = await Promise.all(Array.from(byChr.entries()).map(async ([c, set]) =>
    (await genesOn(c)).filter((g) => set.has(g.id))))
  return parts.flat()
}

/** Traits with their number of candidate genes, most first. */
export function candidateTraits(idx: CandidateIndex): [string, number][] {
  const m = new Map<string, Set<string>>()
  Object.entries(idx.genes).forEach(([id, es]) => es.forEach((e) => e[0].split(/;\s*/).forEach((t) => {
    if (!t) return
    if (!m.has(t)) m.set(t, new Set())
    m.get(t)!.add(id)
  })))
  return Array.from(m.entries()).map(([t, s]) => [t, s.size] as [string, number]).sort((a, b) => b[1] - a[1])
}

/** UniProt-based annotation of the genes on one chromosome (scripts/build_gene_annotation.py). */
export async function annotationOn(chr: string): Promise<Map<string, import('./prioritize').Annotation>> {
  const rows = await getJSON<Record<string, [string, string, string, string, number, string]>>(`annot/${chromFile(chr)}.json`).catch(() => ({} as Record<string, [string, string, string, string, number, string]>))
  return new Map(Object.entries(rows).map(([id, [name, symbol, domains, go, rev, acc]]) =>
    [id, { name, symbol, domains, go, reviewed: rev === 1, acc }]))
}

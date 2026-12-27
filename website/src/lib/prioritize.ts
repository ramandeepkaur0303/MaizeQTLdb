import { TraitCategory } from './map'
import { CandidateEntry, ExprMeta, GeneExpr } from './expression'

/**
 * Transparent ranking of the genes inside a QTL interval. No hidden weights:
 * each gene gets one point per line of evidence, and every point is shown.
 *
 *   1. Expressed in a tissue where the trait is formed (group mean >= 2 TPM).
 *   2. Preferential to those tissues (their mean >= 2x every other group).
 *   3. Functional annotation (UniProt name, InterPro domains, GO process)
 *      matches the trait's biology (keyword list below).
 *   4. Proposed as a candidate gene by a study in the database.
 *
 * Tissues and keywords per trait are defaults chosen from what each trait is
 * about; the page lets a user change the tissues. This narrows a list for
 * follow-up; it is not evidence that a gene causes the QTL.
 */

export type Annotation = { name: string; symbol: string; domains: string; go: string; reviewed: boolean; acc: string }

type Rule = { tissues: string[]; keywords: RegExp; why: string }

const DISEASE = /\b(NB-ARC|disease resistance|resistance protein|receptor-like (?:protein )?kinase|receptor kinase|wall-associated (?:receptor )?kinase|WRKY|pathogenesis-related|chitinase|beta-1,3-glucanase|glucan endo-1,3|thaumatin|defensin|MLO|pleiotropic drug resistance|START domain)/i

// Soybean defaults. Tissue groups are those of the Wm82.a4 atlas (root, nodule, shoot, leaf, flower, seed);
// keywords are matched against the gene description and Arabidopsis best-hit symbol.
export const TRAIT_RULES_EXPR: Partial<Record<TraitCategory, Rule>> = {
  'Yield': { tissues: ['grain', 'inflorescence', 'leaf'], keywords: /\b(cytokinin|gibberellin|auxin|brassinosteroid|MADS|AP2|SPL|squamosa|cell wall invertase|expansin|sucrose|SWEET|grain number|panicle|spike|tiller|Gn1a|IPA1|teosinte branched)/i, why: 'grain number is set in the inflorescence, grain filling in the grain' },
  'Grain and seed morphology': { tissues: ['grain', 'inflorescence'], keywords: /\b(expansin|cytokinin|brassinosteroid|auxin|PP2C|ubiquitin ligase|grain size|grain weight|GS3|GW2|GW5|TGW6|cell number regulator|starch synthase|sucrose synthase)/i, why: 'grain size and weight are set during grain filling' },
  'Grain quality and composition': { tissues: ['grain'], keywords: /\b(starch|amylose|waxy|granule-bound|glucan|beta-glucan|cellulose synthase-like|CslF|CslH|prolamin|hordein|avenin|zein|glutelin|storage protein|cupin|globulin|phytase|inositol|lipoxygenase|lipid|oleosin|fatty acid|desaturase|tocopherol|avenanthramide|mineral|zinc|iron|ferritin|nicotianamine)/i, why: 'starch, storage protein and minerals accumulate in the grain' },
  'Plant morphology': { tissues: ['shoot', 'leaf', 'stem'], keywords: /\b(gibberellin|DELLA|Rht|sd1|brassinosteroid|auxin|strigolactone|TCP|teosinte branched|height|internode|cellulose|lignin|branch|tiller|leaf angle|liguleless)/i, why: 'height, tillering and leaf angle form in the shoot' },
  'Phenology and maturity': { tissues: ['leaf', 'shoot', 'inflorescence'], keywords: /\b(phytochrome|PHY|FT\b|flowering locus|Hd1|Hd3a|Ehd1|CONSTANS|VRN|FRIGIDA|GIGANTEA|pseudo-response|PRR|EARLY FLOWERING|ELF3|LUX|circadian|MADS|AP1|SOC1|dormancy|Vp1|ABA insensitive)/i, why: 'photoperiod is sensed in leaves; flowering at the shoot apex' },
  'Root traits': { tissues: ['root'], keywords: /\b(root|auxin|PIN|LBD|crown root|lateral root|root hair|aquaporin|nitrate transporter|NRT|phosphate transporter|PHT|DRO1|deeper rooting)/i, why: 'root growth, angle and nutrient uptake' },
  'Fungal resistance': { tissues: ['leaf', 'root'], keywords: DISEASE, why: 'rusts, blights, mildews and blotches infect leaves; root and crown rots the root' },
  'Viral resistance': { tissues: ['leaf'], keywords: DISEASE, why: 'infection of leaves' },
  'Insect resistance': { tissues: ['leaf', 'root', 'stem'], keywords: /\b(protease inhibitor|lectin|jasmon|lipoxygenase|terpene synthase|benzoxazinoid|DIMBOA|Bx\d|NB-ARC|chitinase|trichome|Mi-1|nematode)/i, why: 'borers and aphids feed on leaves and stems; nematodes on roots' },
  'Drought tolerance': { tissues: ['root', 'leaf'], keywords: /\b(dehydrin|LEA|late embryogenesis|abscisic|ABA|aquaporin|DREB|NAC|bZIP|MYB|proline|heat shock|HSP|sodium|NHX|SOS|HKT|cation|salt|boron|aluminum|aluminium|ALMT|Sub1|SNORKEL|hypoxia|alcohol dehydrogenase|cold|CBF|ICE1)/i, why: 'water, salt, temperature and ion stress act on roots and leaves' },
  'Heat tolerance': { tissues: ['root', 'leaf'], keywords: /\b(dehydrin|LEA|late embryogenesis|abscisic|ABA|aquaporin|DREB|NAC|bZIP|MYB|proline|heat shock|HSP|sodium|NHX|SOS|HKT|cation|salt|boron|aluminum|aluminium|ALMT|Sub1|SNORKEL|hypoxia|alcohol dehydrogenase|cold|CBF|ICE1)/i, why: 'water, salt, temperature and ion stress act on roots and leaves' },
  'Cold tolerance': { tissues: ['root', 'leaf'], keywords: /\b(dehydrin|LEA|late embryogenesis|abscisic|ABA|aquaporin|DREB|NAC|bZIP|MYB|proline|heat shock|HSP|sodium|NHX|SOS|HKT|cation|salt|boron|aluminum|aluminium|ALMT|Sub1|SNORKEL|hypoxia|alcohol dehydrogenase|cold|CBF|ICE1)/i, why: 'water, salt, temperature and ion stress act on roots and leaves' },
  'Salt tolerance': { tissues: ['root', 'leaf'], keywords: /\b(dehydrin|LEA|late embryogenesis|abscisic|ABA|aquaporin|DREB|NAC|bZIP|MYB|proline|heat shock|HSP|sodium|NHX|SOS|HKT|cation|salt|boron|aluminum|aluminium|ALMT|Sub1|SNORKEL|hypoxia|alcohol dehydrogenase|cold|CBF|ICE1)/i, why: 'water, salt, temperature and ion stress act on roots and leaves' },
  'Waterlogging tolerance': { tissues: ['root', 'leaf'], keywords: /\b(dehydrin|LEA|late embryogenesis|abscisic|ABA|aquaporin|DREB|NAC|bZIP|MYB|proline|heat shock|HSP|sodium|NHX|SOS|HKT|cation|salt|boron|aluminum|aluminium|ALMT|Sub1|SNORKEL|hypoxia|alcohol dehydrogenase|cold|CBF|ICE1)/i, why: 'water, salt, temperature and ion stress act on roots and leaves' },
  'Nutrient use efficiency': { tissues: ['root', 'leaf'], keywords: /\b(dehydrin|LEA|late embryogenesis|abscisic|ABA|aquaporin|DREB|NAC|bZIP|MYB|proline|heat shock|HSP|sodium|NHX|SOS|HKT|cation|salt|boron|aluminum|aluminium|ALMT|Sub1|SNORKEL|hypoxia|alcohol dehydrogenase|cold|CBF|ICE1)/i, why: 'water, salt, temperature and ion stress act on roots and leaves' },
  'Physiology': { tissues: ['leaf'], keywords: /\b(chlorophyll|photosystem|rubisco|light-harvesting|carbonic anhydrase|stomat|senescence|stay-green|chloroplast|nitrogen assimilation|glutamine synthetase)/i, why: 'photosynthesis, water use and senescence in leaves' },
}

export const DEFAULT_RULE: Rule = { tissues: ['leaf', 'shoot', 'seed'], keywords: /a^/, why: 'no trait-specific tissues defined' }

export function ruleFor(category?: string): Rule {
  return (category && TRAIT_RULES_EXPR[category as TraitCategory]) || DEFAULT_RULE
}

export type Evidence = { expressed: boolean; preferential: boolean; annotation: boolean; candidate: boolean; score: number; tissueTPM: number }

export function evidence(g: GeneExpr, meta: ExprMeta, tissues: string[], keywords: RegExp,
  annot?: Annotation, cand?: CandidateEntry[]): Evidence {
  const mean = (grp: string) => {
    let s = 0, n = 0
    meta.tissue_group.forEach((k, i) => { if (k === grp) { s += g.tpm[i]; n++ } })
    return n ? s / n : 0
  }
  const sel = tissues.length ? tissues : meta.groups
  const inT = Math.max(...sel.map(mean))
  const out = meta.groups.filter((x) => !sel.includes(x)).map(mean)
  const expressed = inT >= 2
  const preferential = expressed && out.length > 0 && inT >= 2 * Math.max(...out)
  const text = annot ? `${annot.name} ${annot.symbol} ${annot.domains} ${annot.go}` : ''
  const annotation = !!text && keywords.test(text)
  const candidate = !!cand?.length
  return { expressed, preferential, annotation, candidate, score: +expressed + +preferential + +annotation + +candidate, tissueTPM: Math.round(inT * 10) / 10 }
}

// Words that say nothing about which protein it is: a reported candidate
// described only by these ("catalytic domain") would match half the genome.
const GENERIC = new Set(['domain', 'domains', 'protein', 'proteins', 'family', 'catalytic', 'containing', 'like', 'putative',
  'superfamily', 'subunit', 'type', 'related', 'predicted', 'probable', 'uncharacterized', 'function', 'unknown', 'of', 'and',
  'the', 'in', 'with', 'gene', 'genes', 'repeat', 'region', 'terminal', 'n-terminal', 'c-terminal', 'motif', 'binding', 'site'])

const MAX_TIED = 4
/** Descriptions that matched too many genes equally (text -> number of genes), for the page to explain. */
export const ambiguous = new Map<string, number>()

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !GENERIC.has(w))

/**
 * The candidate gene(s) reported by the study for THIS QTL, matched to the
 * genes of the interval. A gene id matches exactly. A description ("malectin-like
 * domain; leucine-rich repeat") matches a gene when every distinctive word of one
 * of its terms occurs in the gene's UniProt name, InterPro domains or GO process.
 * Only genes with the most matching terms are kept, so a long description does
 * not mark every kinase in the interval.
 */
export function matchReported(reported: string, genes: GeneExpr[], annot: Map<string, Annotation>): Map<string, string[]> {
  const out = new Map<string, string[]>()
  const text = reported.trim()
  if (!text) return out
  const ids = new Set((text.match(/Glyma\.\d{2}G\d{6}/gi) ?? []).map((x) => x.toUpperCase()))
  genes.forEach((g) => { if (ids.has(g.id.toUpperCase())) out.set(g.id, ['gene id named by the study']) })
  const terms = text.split(/[;,|]|\band\b/i).map((t) => t.trim())
    .filter((t) => t && !/^Glyma\./i.test(t)).map((t) => ({ t, w: words(t) })).filter((x) => x.w.length > 0)
  if (!terms.length) return out
  const hits = new Map<string, string[]>()
  genes.forEach((g) => {
    const a = annot.get(g.id)
    if (!a) return
    const hay = ` ${words(`${a.name} ${a.symbol} ${a.domains} ${a.go}`).join(' ')} `
    const m = terms.filter((x) => x.w.every((w) => hay.includes(` ${w} `))).map((x) => x.t)
    if (m.length) hits.set(g.id, m)
  })
  // A term shared by many genes of the interval says little; weight each term by 1 / (genes it matches).
  const freq = new Map<string, number>()
  hits.forEach((m) => m.forEach((t) => freq.set(t, (freq.get(t) ?? 0) + 1)))
  const score = (m: string[]) => m.reduce((s, t) => s + 1 / (freq.get(t) ?? 1), 0)
  const top = Math.max(0, ...Array.from(hits.values()).map(score))
  const best = Array.from(hits.entries()).filter(([, m]) => score(m) >= top - 1e-9)
  // Five or more genes tied: the description does not single out a gene, so none is marked.
  if (best.length <= MAX_TIED) best.forEach(([id, m]) => { if (!out.has(id)) out.set(id, m) })
  else ambiguous.set(text, best.length)
  return out
}

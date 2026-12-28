// Zea mays reference assembly. Chromosome lengths are those of B73 reference genome, Zm-B73-REFERENCE-NAM-5.0 (GCF_902167145.1).
//
// Every position on the site is shown on this assembly; each record also keeps the position its study
// published, in the column beside it, so nothing is lost to the projection.

export interface Assembly {
  accession: string
  name: string
  cultivar: string
  year: number
  /** The reference everything is shown on. */
  primary: boolean
  lengths: Record<string, number>
}

export const ASSEMBLIES: Record<string, Assembly> = {
  'B73 RefGen_v5': {
    accession: 'GCF_902167145.1',
    name: 'B73 RefGen_v5',
    cultivar: 'B73',
    year: 2020,
    primary: true,
    lengths: {
      '1': 308452471,
      '2': 243675191,
      '3': 238017767,
      '4': 250330460,
      '5': 226353449,
      '6': 181357234,
      '7': 185808916,
      '8': 182411202,
      '9': 163004744,
      '10': 152435371
    },
  },
  'B73 RefGen_v4': {
    accession: '',
    name: 'B73 RefGen_v4',
    cultivar: 'B73',
    year: 2017,
    primary: false,
    lengths: {'1': 307041717, '2': 244442276, '3': 235667834, '4': 246994605, '5': 223902240, '6': 174033170, '7': 182381542, '8': 181122637, '9': 159769782, '10': 150982314},
  },
  'B73 RefGen_v3': {
    accession: '',
    name: 'B73 RefGen_v3',
    cultivar: 'B73',
    year: 2013,
    primary: false,
    lengths: {'1': 301476924, '2': 237917468, '3': 232245527, '4': 242062272, '5': 217959525, '6': 169407836, '7': 176826311, '8': 175377492, '9': 157038028, '10': 149632204},
  },
  'B73 RefGen_v2': {
    accession: '',
    name: 'B73 RefGen_v2',
    cultivar: 'B73',
    year: 2010,
    primary: false,
    lengths: {'1': 301354135, '2': 237068873, '3': 232140174, '4': 241473504, '5': 217872852, '6': 169174353, '7': 176764762, '8': 175793759, '9': 156750706, '10': 150189435},
  },
}

/** The assembly every position on the site is on. */
export const DEFAULT_ASSEMBLY = 'B73 RefGen_v5'

export function assemblyFor(name?: string | null): Assembly | null {
  if (!name) return ASSEMBLIES[DEFAULT_ASSEMBLY] ?? null
  return ASSEMBLIES[name.trim()] ?? null
}

/** Chromosomes are keyed by bare number; pages also pass "Chr03". */
export const chromKey = (c: string) => String(+String(c).replace(/^\D+/, '') || c)

/** How much two assemblies differ on one chromosome, as a fraction of the first. */
export function lengthDelta(a: string, b: string, chromosome: string): number | null {
  const la = ASSEMBLIES[a]?.lengths[chromKey(chromosome)], lb = ASSEMBLIES[b]?.lengths[chromKey(chromosome)]
  return la && lb ? (lb - la) / la : null
}

export function sameAssembly(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return true
  return a.trim() === b.trim()
}

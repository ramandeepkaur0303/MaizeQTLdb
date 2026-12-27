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
    cultivar: 'B73 RefGen_v5',
    year: 0,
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
}

/** The assembly every position on the site is on. */
export const DEFAULT_ASSEMBLY = 'B73 RefGen_v5'

export function assemblyFor(name?: string | null): Assembly | null {
  if (!name) return ASSEMBLIES[DEFAULT_ASSEMBLY] ?? null
  return ASSEMBLIES[name.trim()] ?? null
}

/** How far the same coordinate sits apart on two assemblies, when both are known. */
export function lengthDelta(a: string, b: string, chromosome: string): number | null {
  const x = assemblyFor(a), y = assemblyFor(b)
  if (!x || !y) return null
  const la = x.lengths[chromosome], lb = y.lengths[chromosome]
  return la && lb ? lb - la : null
}

export function sameAssembly(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return true
  return a.trim() === b.trim()
}

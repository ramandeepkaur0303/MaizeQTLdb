import { dataUrl } from './dataUrl'
import { SPECIES } from './species'
import type { PgddBlock } from './externalLinks'

/** Collinear gene pairs taken from PGDD 2.0's MCScanX files: partner gene, our gene, gene pairs in the block. */
const cache = new Map<string, Promise<Map<string, [string, number][]>>>()
async function text(url: string): Promise<string> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`pairs ${r.status}`)
  const buf = await r.arrayBuffer(), u = new Uint8Array(buf)
  if (u[0] !== 0x1f || u[1] !== 0x8b) return new TextDecoder().decode(buf)
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
}
const key = (g: string) => g.toLowerCase().replace(/(_t\d+|\.t?\d+(\.v[\d.]+)?)$/, '')
function table(code: string) {
  if (!cache.has(code)) {
    const p = text(dataUrl(`synteny/${code}.tsv.gz`)).then((t) => {
      const m = new Map<string, [string, number][]>()
      for (const l of t.split('\n')) {
        const [a, b, n] = l.split('\t')
        if (!b) continue
        const k = key(a), v = m.get(k)
        if (v) v.push([b, +n]); else m.set(k, [[b, +n]])
      }
      return m
    })
    p.catch(() => cache.delete(code))
    cache.set(code, p)
  }
  return cache.get(code)!
}
export async function pairBlocks(code: string, gene: string): Promise<PgddBlock[]> {
  const t = await table(code)
  const hits = t.get(key(gene)) ?? t.get(gene.toLowerCase()) ?? []
  return [...hits].sort((x, y) => y[1] - x[1]).map(([g, n]) => ({ partner_species_code: SPECIES.pgdd.code, partner_gene: g, anchors: n } as PgddBlock))
}

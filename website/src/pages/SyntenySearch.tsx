import { FormEvent, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Loader2, Search } from 'lucide-react'
import PageHero from '../components/PageHero'
import { useCSV } from '../lib/useCSV'
import { QTLRecord } from '../lib/types'
import { findGenes, recordRegion, GeneExpr } from '../lib/expression'
import { PGDD, pgddBlocks, PgddBlock } from '../lib/externalLinks'

// Legume and other genomes in PGDD 2.0 with collinearity to B73 RefGen_v5; the code is PGDD's genome prefix.
const GENOMES: [string, string, string][] = [
  ['Pvu2', 'Common bean (Phaseolus vulgaris)', 'Pvu_PJY4_01G028780'],
  ['Vun', 'Cowpea (Vigna unguiculata)', ''],
  ['Medtr', 'Medicago truncatula', ''],
  ['Ahy', 'Peanut (Arachis hypogaea)', ''],
  ['Glyso', 'Wild maize (Glycine soja)', 'GlysoPI483463.18G020700'],
  ['Ath', 'Arabidopsis thaliana', ''],
  ['Glyma', 'Maize itself (find the duplicated copy)', 'Zm00001eb000010'],
]
const FLANKS = [[250_000, '± 250 kb'], [500_000, '± 500 kb'], [1_000_000, '± 1 Mb'], [2_000_000, '± 2 Mb']] as const

type Hit = { gene: GeneExpr | null; partner: string; block: PgddBlock; nQtl: number; traits: [string, number][]; region: string }

export default function SyntenySearch() {
  const qtl = useCSV<QTLRecord>('qtl.csv')
  const [code, setCode] = useState('Pvu2')
  const [gene, setGene] = useState('')
  const [flank, setFlank] = useState<number>(1_000_000)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [asked, setAsked] = useState('')

  const placed = useMemo(() => qtl.data.map((r) => ({ r, reg: recordRegion(r.chromosome, r.position_interval) })).filter((x) => x.reg), [qtl.data])

  async function run(e?: FormEvent, override?: [string, string]) {
    e?.preventDefault()
    const [c, g0] = override ?? [code, gene]
    const g = g0.trim().replace(new RegExp(`^${c}_`), '')
    if (!g) return
    setBusy(true); setErr(''); setHits(null); setAsked(`${c}_${g}`)
    try {
      let res: { blocks: PgddBlock[] } | null = null
      for (const id of [`${c}_${g}`, `${c}_${g}.1`]) {
        try { const r = await pgddBlocks(id); if (r.blocks?.length) { res = r; break } } catch { /* try next form */ }
      }
      if (!res) { setErr(`PGDD 2.0 has no collinear blocks for ${c}_${g}. Check the gene id (as PGDD writes it) or try another genome.`); return }
      const soy = res.blocks.filter((b) => b.partner_species_code === 'Glyma' && b.partner_gene)
      if (!soy.length) { setErr('The gene is in PGDD 2.0, but no collinear maize block contains it.'); return }
      const genes = await findGenes(soy.map((b) => b.partner_gene!))
      setHits(soy.map((b, i) => {
        const gx = genes[i].gene
        let nQtl = 0
        const t = new Map<string, number>()
        let region = ''
        if (gx) {
          const a = Math.max(0, gx.start - flank), z = gx.end + flank
          region = `${gx.chr}:${a}-${z}`
          for (const { r, reg } of placed) {
            if (reg!.chr === gx.chr && reg!.start < z && reg!.end > a) { nQtl++; t.set(r.trait, (t.get(r.trait) ?? 0) + 1) }
          }
        }
        return { gene: gx, partner: b.partner_gene!.replace(/^Glyma_/, '').replace(/\.\d+$/, ''), block: b, nQtl, region,
                 traits: [...t.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6) }
      }))
    } catch {
      setErr('PGDD 2.0 could not be reached. Try again in a moment.')
    } finally { setBusy(false) }
  }

  return (
    <div>
      <PageHero eyebrow="Explore" title="Synteny search"
        subtitle="Start from a gene in another legume (or Arabidopsis) and find the matching maize region through PGDD 2.0 collinearity, then the maize QTL around it. Because maize went through two whole-genome duplications, one gene usually leads to two maize regions." />

      <form onSubmit={run} className="card grid gap-4 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_auto_auto] lg:items-end">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-wheat-700">Genome</span>
          <select className="input" value={code} onChange={(e) => setCode(e.target.value)}>
            {GENOMES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-wheat-700">Gene id (as in PGDD 2.0)</span>
          <input className="input" value={gene} onChange={(e) => setGene(e.target.value)} placeholder={GENOMES.find((g) => g[0] === code)?.[2] || 'gene id'} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-wheat-700">QTL window</span>
          <select className="input" value={flank} onChange={(e) => setFlank(+e.target.value)}>
            {FLANKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <button className="btn-primary h-[42px] px-6" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Find</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <span className="py-1 text-wheat-500">Examples:</span>
        {GENOMES.filter((g) => g[2]).map(([c, n, ex]) => (
          <button key={c} className="rounded-full border border-wheat-200 bg-white px-3 py-1 font-medium text-wheat-700 hover:border-green-400 hover:text-green-700"
            onClick={() => { setCode(c); setGene(ex); run(undefined, [c, ex]) }}>{n.split(' (')[0]}: {ex}</button>
        ))}
        <a className="py-1 text-green-700 underline" href={`${PGDD}/`} target="_blank" rel="noreferrer">Look up gene ids in PGDD 2.0</a>
      </div>

      {err && <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{err}</p>}
      {hits && (
        <section className="mt-8">
          <h2 className="text-xl font-bold text-wheat-900">{asked}: {hits.length} maize region{hits.length === 1 ? '' : 's'}</h2>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {hits.map((h, i) => (
              <div key={i} className="card">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="font-mono text-lg font-semibold text-wheat-900">{h.partner}</div>
                    <div className="text-sm text-wheat-500">
                      {h.gene ? `${h.gene.chr}:${h.gene.start.toLocaleString()}-${h.gene.end.toLocaleString()}` : 'position not in the a4 annotation'}
                      {' · '}block of {h.block.anchors.toLocaleString()} collinear gene pairs
                    </div>
                  </div>
                  <div className="text-right"><div className="text-3xl font-extrabold text-green-700">{h.nQtl.toLocaleString()}</div><div className="text-xs text-wheat-500">QTL / GWAS records nearby</div></div>
                </div>
                {h.traits.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {h.traits.map(([t, n]) => <li key={t} className="badge">{t} · {n}</li>)}
                  </ul>
                )}
                {h.region && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link className="btn" to={`/search?q=${encodeURIComponent(h.region)}`}>Records in this window <ArrowRight className="h-4 w-4" /></Link>
                    <Link className="btn" to={`/expression?region=${encodeURIComponent(h.region)}&label=${encodeURIComponent('Syntenic to ' + asked)}`}>Rank genes here</Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

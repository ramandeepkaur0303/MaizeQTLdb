import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import PageHero from '../components/PageHero'
import ExpressionHeatmap from '../components/ExpressionHeatmap'
import GenePriorityTable from '../components/GenePriorityTable'
import PgddPromo from '../components/PgddPromo'
import { convertInterval, ensureChain, liftoverManifest } from '../lib/liftover'
import {
  CandidateIndex, ExprMeta, GeneExpr, MAX_REGION_BP, candidateGenes, candidateIndex, candidateTraits,
  exprMeta, findGenes, genesIn, parseRegion, regionText,
} from '../lib/expression'

const EXAMPLES: { label: string; params: Record<string, string> }[] = [
  { label: 'Rhg1 (SCN resistance), 8 1.60–1.68 Mb', params: { region: '8:1600000-1680000', label: 'Rhg1 locus', trait: 'Nematode resistance' } },
  { label: 'Gene list (Rhg1 genes)', params: { genes: 'Zm00001eb000010, Zm00001eb000010, Zm00001eb000010' } },
  { label: 'Seed oil/protein QTL, 10 31–33 Mb', params: { region: '10:31-33 Mb', trait: 'Seed protein and amino acids' } },
  { label: 'Seed oil hotspot, 5 39–42 Mb', params: { region: '5:39-42 Mb', trait: 'Seed oil and fatty acids' } },
]

/**
 * Expression of maize genes across organs: by gene id, or every gene in a
 * physical interval (from a QTL or MetaQTL row, or typed in).
 */
export default function ExpressionPage() {
  const [params, setParams] = useSearchParams()
  const region = params.get('region') ?? ''
  const geneParam = params.get('genes') ?? ''
  const label = params.get('label') ?? ''
  const candTrait = params.get('candidates') ?? ''
  const traitParam = params.get('trait') ?? ''
  const reportedCg = params.get('cg') ?? ''
  const asm = params.get('asm') ?? 'B73 RefGen_v5'
  const [asmOptions, setAsmOptions] = useState<string[]>([])
  const [converted, setConverted] = useState<string | null>(null)
  useEffect(() => {
    liftoverManifest().then((m) => setAsmOptions(m ? m.pairs.filter((p) => p.to === 'B73 RefGen_v5').map((p) => p.from) : []))
  }, [])
  const [view, setView] = useState<'ranked' | 'heatmap'>('ranked')
  const [cidx, setCidx] = useState<CandidateIndex | null>(null)
  const [text, setText] = useState(region || geneParam)
  const [meta, setMeta] = useState<ExprMeta | null>(null)
  const [genes, setGenes] = useState<GeneExpr[] | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [messages, setMessages] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    exprMeta().then(setMeta).catch((e) => setError(String(e)))
    candidateIndex().then(setCidx).catch(() => setCidx({ genes: {}, summary: {} }))
  }, [])
  useEffect(() => { setText(region || geneParam) }, [region, geneParam])

  useEffect(() => {
    let live = true
    setGenes(null); setMessages([]); setNotes({}); setError(null)
    if (!region && !geneParam && !candTrait) return
    setLoading(true)
    const run = async () => {
      if (candTrait) {
        const g = await candidateGenes(candTrait === 'all' ? undefined : candTrait)
        if (live) setGenes(g)
      } else if (region) {
        let r = parseRegion(region)
        if (!r) throw new Error(`"${region}" is not a region. Write it as 8:1500000-1800000 or 8:1.5-1.8 Mb.`)
        setConverted(null)
        if (asm !== 'B73 RefGen_v5') {
          if (!(await ensureChain(asm, 'B73 RefGen_v5'))) throw new Error(`No correspondence published for ${asm} → B73 RefGen_v5.`)
          const c = convertInterval(r.chr, r.start, r.end, asm, 'B73 RefGen_v5')
          if (!c.ok) throw new Error(`Could not convert the interval from ${asm}: ${c.reason}`)
          r = { chr: c.chromosome, start: c.start, end: c.end }
          if (live) setConverted(`${asm} ${region} → B73 RefGen_v5 ${r.chr}:${r.start.toLocaleString()}-${r.end.toLocaleString()}${c.note ? ` (${c.note})` : ''}`)
        }
        if (r.end - r.start > MAX_REGION_BP) throw new Error(`The interval is ${((r.end - r.start) / 1e6).toFixed(1)} Mb. Intervals wider than ${MAX_REGION_BP / 1e6} Mb hold too many genes to point to candidates; narrow it down.`)
        const g = await genesIn(r.chr, r.start, r.end)
        if (live) setGenes(g)
      } else {
        const ids = geneParam.split(/[\s,;]+/).filter(Boolean).slice(0, 500)
        const hits = await findGenes(ids)
        if (!live) return
        const found = hits.filter((h) => h.gene).map((h) => h.gene as GeneExpr)
        const n: Record<string, string> = {}
        hits.forEach((h) => { if (h.gene && h.note) n[h.gene.id] = h.note })
        setNotes(n)
        setMessages(hits.filter((h) => !h.gene).map((h) => `${h.query}: ${h.note}`))
        setGenes(Array.from(new Map(found.map((g) => [g.id, g])).values()))
      }
    }
    run().catch((e) => live && setError(e.message ?? String(e))).finally(() => live && setLoading(false))
    return () => { live = false }
  }, [region, geneParam, candTrait, asm])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setParams(parseRegion(t) ? { region: t } : { genes: t })
  }

  const r = region ? parseRegion(region) : null

  return (
    <div>
      <PageHero
        eyebrow="Data"
        title="Gene expression"
        subtitle="Where and how strongly maize genes are expressed: 29 tissues from root and nodule to developing kernel. Look up genes by ID, or list every gene inside a QTL or MetaQTL interval."
        variant="side"
      />

      <form onSubmit={submit} className="card mb-4">
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-wheat-600" htmlFor="expr-q">Gene IDs or physical region</label>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-wheat-500" />
            <input id="expr-q" className="input pl-8" value={text} onChange={(e) => setText(e.target.value)}
              placeholder="Zm00001eb000010, Zm00001eb020010 …  or  8:1.5-1.8 Mb" />
          </div>
          <button className="btn" type="submit">Show expression</button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2 text-sm">
          <span className="text-wheat-600">Examples:</span>
          {EXAMPLES.map((x) => (
            <button key={x.label} type="button" className="underline decoration-wheat-300 hover:decoration-wheat-700" onClick={() => setParams(x.params)}>{x.label}</button>
          ))}
        </div>
      </form>

      {cidx && (
        <div className="card mb-4">
          <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-wheat-600" htmlFor="cand-trait">Reported candidate genes by trait</label>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select id="cand-trait" className="input w-auto" value={candTrait}
              onChange={(e) => setParams(e.target.value ? { candidates: e.target.value } : {})}>
              <option value="">Choose a trait…</option>
              <option value="all">All traits ({Object.keys(cidx.genes).length.toLocaleString()} genes)</option>
              {candidateTraits(cidx).map(([t, n]) => <option key={t} value={t}>{t} ({n.toLocaleString()})</option>)}
            </select>
            <span className="text-wheat-600">
              Gene models that the source studies proposed as candidate genes (from the{' '}
              <Link className="underline" to="/data/candidate-genes">Candidate genes</Link> table), with their expression.
            </span>
          </div>
        </div>
      )}

      {r && asmOptions.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="asm">These coordinates are on</label>
          <select id="asm" className="input w-auto py-1" value={asm}
            onChange={(e) => { const n = new URLSearchParams(params); if (e.target.value === 'B73 RefGen_v5') n.delete('asm'); else n.set('asm', e.target.value); setParams(n) }}>
            <option>B73 RefGen_v5</option>
            {asmOptions.map((a) => <option key={a}>{a}</option>)}
          </select>
          {converted && <span className="text-green-800">Converted: {converted}</span>}
          <Link className="text-xs underline" to="/convert">Assembly conversion</Link>
        </div>
      )}
      {r && (
        <div className="mb-3 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>{label || 'Region'}</strong> · {r.chr}:{(r.start / 1e6).toFixed(2)}–{(r.end / 1e6).toFixed(2)} Mb on {asm}{asm !== 'B73 RefGen_v5' ? ', converted to B73 RefGen_v5 for the gene list' : ''}.
          Record positions on B73 RefGen_v5 come from markers, cM interpolation or genome alignment (see each record's
          Placement). cM-interpolated intervals are approximate: check the source study before naming a candidate gene.
        </div>
      )}
      {messages.length > 0 && (
        <ul className="mb-3 list-disc rounded border border-wheat-200 p-3 pl-7 text-sm text-wheat-700">
          {messages.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}
      {error && <p className="mb-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {loading && <p className="text-sm text-wheat-600">Loading expression data…</p>}
      {genes && meta && !loading && (
        genes.length ? (
          <>
            <div className="mb-3 inline-flex rounded border border-wheat-200 bg-wheat-100 p-1">
              {([['ranked', 'Ranked genes (prioritisation)'], ['heatmap', 'Expression heatmap']] as const).map(([k, l]) => (
                <button key={k} onClick={() => setView(k)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${view === k ? 'bg-white text-wheat-900 shadow-sm' : 'text-wheat-600 hover:text-wheat-900'}`}>{l}</button>
              ))}
            </div>
            {view === 'ranked'
              ? <GenePriorityTable key={`${region}|${geneParam}|${candTrait}|${traitParam}`} genes={genes} meta={meta} candidates={cidx?.genes}
                  trait={traitParam || undefined} reported={reportedCg} reportedLabel={label}
                  filename={`maizeqtldb_ranked_genes_${r ? regionText(r).replace(/[:]/g, '_') : candTrait ? candTrait.replace(/\W+/g, '_') : 'genes'}.csv`} />
              : <ExpressionHeatmap key={`${region}|${geneParam}|${candTrait}`} genes={genes} meta={meta} notes={notes}
                  candidates={cidx?.genes} initialShow={candTrait ? 'all' : 'expressed'}
                  filename={`maizeqtldb_expression_${r ? regionText(r).replace(/[:]/g, '_') : candTrait ? `candidates_${candTrait.replace(/\W+/g, '_')}` : 'genes'}.csv`} />}
          </>
        ) : <p className="text-sm text-wheat-600">No gene found.</p>
      )}

      {meta && (
        <section className="mt-8 text-sm leading-relaxed text-wheat-700">
          <h2 className="mb-2 text-base font-semibold text-wheat-900">About these data</h2>
          <p>
            Expression is the B73 RefGen_v5 gene atlas of the JGI Plant Gene Atlas:{' '}
            {meta.n_samples} RNA-seq samples, collapsed into {meta.tissues.length} tissues (root, nodule, shoot tip, stem, leaf,
            flower and eight kernel stages; the diurnal and nitrogen series are averaged within their tissue), published by{' '}
            <a className="underline" href={meta.doi} target="_blank" rel="noreferrer">Sreedasyam et al. (2023) <em>Nucleic Acids Research</em> 51:8383</a>{' '}
            and distributed by the <a className="underline" href="https://data.legumeinfo.org/Glycine/max/expression/" target="_blank" rel="noreferrer">LegumeInfo / MaizeGDB datastore</a>.
            Values are the published TPM, not re-quantified, averaged over the replicates of each tissue (hover a column
            name for its sample count). The atlas covers {meta.n_genes.toLocaleString()} of the B73 reference genome, Zm-B73-REFERENCE-NAM-5.0 (GCF_902167145.1) gene models;
            {' '}{meta.n_expressed.toLocaleString()} reach 1 TPM in at least one tissue and {meta.n_grain_preferential.toLocaleString()} are
            kernel-preferential. The full table is on the <Link className="underline" to="/downloads">Downloads</Link> page.
          </p>
          {cidx?.summary?.genes !== undefined && (
            <p className="mt-2">
              Reported candidate genes: {cidx.summary.genes.toLocaleString()} B73 RefGen_v5 gene models named by the studies are
              marked. Candidates recorded only as a symbol, a function or an older (Wm82.a1) id are not placed on a gene model here.
            </p>
          )}
        </section>
      )}
      <div className="mt-6"><PgddPromo context="Found a candidate gene? See its WGD paralogue and its orthologues in other legumes:" /></div>
    </div>
  )
}

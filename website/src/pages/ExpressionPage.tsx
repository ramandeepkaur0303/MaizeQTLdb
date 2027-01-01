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
  { label: "Busiest hotspot, chr 8 166\u2013167 Mb", params: {"region": "8:166-167 Mb", "label": "hotspot HS002", "trait": ""} },
  { label: "Gene list (first genes on Chr01)", params: {"genes": "Zm00001eb000010, Zm00001eb000020, Zm00001eb000030"} },
  { label: "Region around Zm00001eb032780", params: {"region": "1:183-185 Mb"} },
]

/**
 * Expression of Zea mays genes across organs: by gene id, or every gene in a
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
        if (!r) throw new Error(`"${region}" is not a region. Write it as 1:1500000-1800000 or 1:1.5-1.8 Mb.`)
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
        subtitle="Where and how strongly Zea mays genes are expressed: 92 tissue and stage groups from the B73 developmental atlas, grouped as root, leaf and shoot, internode, tassel and anther, ear and silk, seed, pericarp, endosperm and embryo. Look up genes by ID, or list every gene inside a QTL or MetaQTL interval."
        variant="side"
      />

      <form onSubmit={submit} className="card mb-4">
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-wheat-600" htmlFor="expr-q">Gene IDs or physical region</label>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-wheat-500" />
            <input id="expr-q" className="input pl-8" value={text} onChange={(e) => setText(e.target.value)}
              placeholder="Zm00001eb143080, Zm00001eb067740  or  Chr3:160-162 Mb" />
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
      {meta && !meta.n_genes && !loading && (
        <section className="rounded border border-wheat-200 bg-wheat-50 p-4 text-sm text-wheat-700">
          <h2 className="mb-1 text-base font-semibold text-wheat-900">No expression atlas yet for this species</h2>
          <p>
            Nothing is shown here because no published expression matrix has been compiled for{' '}
            {meta.assembly ? <>the {meta.assembly} gene models</> : <>this genome</>} yet. The page will fill as soon as one is:
            we take per-gene expression from published atlases (EBI Expression Atlas, GEO/ArrayExpress and the crop's own
            database) rather than estimating it, so a species with no deposited matrix stays empty rather than showing a
            figure that is not backed by data.
          </p>
          <p className="mt-2">
            If you know of a published expression atlas for this species, please{' '}
            <a className="underline" href="mailto:plantgenomemapping@gmail.com?subject=Expression%20data">tell us</a> and we will add it.
          </p>
        </section>
      )}
      {genes && meta && !!meta.n_genes && !loading && (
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

      {meta && !!meta.n_genes && (
        <section className="mt-8 text-sm leading-relaxed text-wheat-700">
          <h2 className="mb-2 text-base font-semibold text-wheat-900">About these data</h2>
          <p>
            Expression comes from the EMBL-EBI Expression Atlas experiment{' '}
            <a className="underline" href={meta.doi} target="_blank" rel="noreferrer">{meta.accession}</a>, covering {meta.tissues.length} tissues
            or stages: {meta.tissues.join(', ')}. Values are the published TPM, not re-quantified, with one value per tissue, so
            small differences between tissues should not be over-read. The set covers {meta.n_genes.toLocaleString()} gene models;
            {' '}{meta.n_expressed.toLocaleString()} reach 1 TPM in at least one tissue. The full table is on
            the <Link className="underline" to="/downloads">Downloads</Link> page.
          </p>
          {cidx?.summary?.genes !== undefined && (
            <p className="mt-2">
              Reported candidate genes: {cidx.summary.genes.toLocaleString()} B73 RefGen_v5 gene models named by the studies are
              marked. Candidates recorded only as a symbol, a function or an older gene id are not placed on a gene model here.
            </p>
          )}
        </section>
      )}
      <div className="mt-6"><PgddPromo context="Found a candidate gene? See its duplicates and its orthologues in other plants:" /></div>
    </div>
  )
}

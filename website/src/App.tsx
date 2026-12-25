import { useEffect, useMemo, useState } from 'react'
import { Routes, Route, Navigate, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Search, Flame, Disc, ArrowLeftRight, Dna, Database, BookOpen, Download, ExternalLink, Moon, Sun, Sprout, Filter } from 'lucide-react'
import { dataUrl, fetchCsv, fetchJson } from './lib/data'

type Rec = Record<string, string>
type ExprTuple = [string, number, number, string, number, number, number, number[], string]
interface ExprMeta { accession: string; source_url: string; tissues: { id: string; label: string; group: string }[]; total_genes: number; expressed_genes: number }
interface Summary { counts: Record<string, number>; chromosomes: string[]; chr_lengths: Record<string, number>; by_chromosome: Rec[]; by_category: Rec[] }

const PGDD = 'https://chibba.agtec.uga.edu'
const CHRS = ['Chr01', 'Chr02', 'Chr03', 'Chr04', 'Chr05', 'Chr06', 'Chr07', 'Chr08', 'Chr09', 'Chr10']
const PALETTE = ['#d97706', '#b45309', '#92400e', '#ca8a04', '#a16207', '#9f1239', '#881337', '#be123c', '#c2410c', '#ea580c']

function parseRegion(q: string) {
  const m = q.trim().match(/^(?:chr|zm)?0?(\d{1,2})\s*[:\s]\s*([\d.]+)\s*[-–..]\s*([\d.]+)\s*(mb|kb|bp)?$/i)
  if (!m) return null
  const c = parseInt(m[1], 10)
  if (c < 1 || c > 10) return null
  const a = parseFloat(m[2]), b = parseFloat(m[3])
  const u = (m[4] || (b < 350 ? 'mb' : 'bp')).toLowerCase()
  const mult = u === 'mb' ? 1e6 : u === 'kb' ? 1e3 : 1
  return { chr: `Chr${String(c).padStart(2, '0')}`, start: Math.min(a, b) * mult, end: Math.max(a, b) * mult }
}

function PgddBanner() {
  const logo = `${import.meta.env.BASE_URL}images/logos/pgdd.png`
  return (
    <div className="rounded-2xl border border-amber-300/60 bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white shadow">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img src={logo} alt="PGDD 2.0" className="h-10 w-10 rounded-xl bg-white p-1" />
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">PGDD 2.0 Comparative Synteny (Zmay)</div>
            <div className="text-sm font-bold">39,035 Verified Maize B73 v5 Genes in PGDD 2.0</div>
            <div className="text-xs text-stone-300">Explore maize whole-genome duplication &amp; synteny vs sorghum, rice, foxtail millet &amp; wheat.</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {[['Sorbi', 'Sorghum'], ['Osat', 'Rice'], ['Sita', 'Foxtail'], ['Triae', 'Wheat']].map(([c, n]) => (
            <a key={c} href={`${PGDD}/dotplot/?sp1=Zmay&sp2=${c}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 font-medium text-amber-100 hover:bg-white/20">
              Zmay vs {n} <ExternalLink className="h-3 w-3" />
            </a>
          ))}
          <a href={`${PGDD}/riparian/?sp1=Zmay&sp2=Sorbi`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 font-bold text-stone-950 hover:bg-amber-300">
            Riparian <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  )
}

function HomePage() {
  const [sum, setSum] = useState<Summary | null>(null)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  useEffect(() => { fetchJson<Summary>('summary.json').then(setSum) }, [])
  const c = sum?.counts || {}
  const hero = `${import.meta.env.BASE_URL}images/maize-hero.jpg`
  const chips = [
    { l: 'tb1 (Chr01:268-272 Mb)', q: 'Chr01:268-272 Mb' },
    { l: 'ZmCCT10 (Chr10:94-96 Mb)', q: 'Chr10:94-96 Mb' },
    { l: 'Grain length', q: 'Grain length' },
    { l: 'Flowering time', q: 'Flowering' },
    { l: 'Plant height', q: 'Plant height' },
  ]
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-stone-950 text-white shadow-xl">
        <img src={hero} alt="Zea mays field" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950/95 via-amber-950/80 to-rose-950/55" />
        <div className="relative z-10 p-8 md:p-11">
          <div className="inline-flex rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/40">
            Zea Genus QTLome &middot; B73 RefGen_v5 &middot; EBI E-MTAB-3826 &middot; PGDD 2.0 (Zmay)
          </div>
          <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight md:text-4xl">
            MaizeQTLdb: Curated Zea Genus QTL, GWAS, Expression &amp; Synteny Portal
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-200">
            Integrating <strong>{(c.total_records || 30527).toLocaleString()}</strong> curated maize loci, <strong>{(c.mqtl || 1918).toLocaleString()}</strong> Physical Meta-QTLs,{' '}
            <strong>{(c.hotspots || 55).toLocaleString()}</strong> hotspots, <strong>43,459</strong> B73 v5 RNA-seq profiles, and <strong>39,035</strong> PGDD 2.0 synteny links.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`) }} className="mt-5 flex max-w-2xl flex-wrap gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Chr01:268-272 Mb, Zm00001eb054440, tb1, Grain length..." className="flex-1 min-w-[240px] rounded-xl bg-white px-4 py-3 text-sm text-stone-900 shadow" />
            <button type="submit" className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-stone-950 hover:bg-amber-300">Search MaizeQTLdb</button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map((ch) => <button key={ch.q} onClick={() => navigate(`/search?q=${encodeURIComponent(ch.q)}`)} className="rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/20">{ch.l}</button>)}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {[
          ['Curated Loci', (c.total_records || 30527).toLocaleString(), 'GWAS + OA QTL'],
          ['Meta-QTLs', (c.mqtl || 1918).toLocaleString(), `${c.mqtl_high_conf || 193} High Conf`],
          ['Hotspots', (c.hotspots || 55).toLocaleString(), '5 Mb windows'],
          ['RNA-seq Profiles', '43,459', 'EBI E-MTAB-3826'],
          ['PGDD 2.0 (Zmay)', '39,035', 'Verified synteny'],
          ['Zea Literature', (c.papers_indexed || 1134).toLocaleString(), 'Maize + Teosinte'],
        ].map(([lbl, val, sub]) => (
          <div key={lbl} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{val}</div>
            <div className="text-xs font-bold">{lbl}</div>
            <div className="text-[11px] text-stone-500">{sub}</div>
          </div>
        ))}
      </div>

      <PgddBanner />

      {sum && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="mb-3 text-sm font-bold">Loci Across Maize Chromosomes (Chr01–Chr10)</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sum.by_chromosome}><XAxis dataKey="chromosome" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="gwas" fill="#d97706" /><Bar dataKey="qtl" fill="#9f1239" /></BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="mb-3 text-sm font-bold">Trait Categories</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sum.by_category} layout="vertical"><XAxis type="number" tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="category" width={150} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="total" fill="#b45309" /></BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SearchPage() {
  const [params, setParams] = useSearchParams()
  const qParam = params.get('q') || ''
  const [input, setInput] = useState(qParam)
  const [chrF, setChrF] = useState('ALL')
  const [typeF, setTypeF] = useState('ALL')
  const [minLogP, setMinLogP] = useState(0)
  const [qtl, setQtl] = useState<Rec[]>([])
  const [gwas, setGwas] = useState<Rec[]>([])
  const [genes, setGenes] = useState<Rec[]>([])
  useEffect(() => { Promise.all([fetchCsv('qtl.csv'), fetchCsv('gwas.csv'), fetchCsv('cloned_genes.csv')]).then(([q, g, cg]) => { setQtl(q); setGwas(g); setGenes(cg) }) }, [])
  const region = useMemo(() => parseRegion(qParam), [qParam])
  const hits = useMemo(() => {
    const all = typeF === 'QTL' ? qtl : typeF === 'GWAS' ? gwas : [...qtl, ...gwas]
    const ql = qParam.trim().toLowerCase()
    return all.filter((r) => {
      if (chrF !== 'ALL' && r.chromosome !== chrF) return false
      if (minLogP > 0 && (parseFloat(r.neg_log10_p || '0') || 0) < minLogP) return false
      if (region) {
        if (r.chromosome !== region.chr) return false
        return parseInt(r.end_bp || r.pos_bp || '0', 10) >= region.start && parseInt(r.start_bp || r.pos_bp || '0', 10) <= region.end
      }
      if (!ql) return true
      return (r.trait || '').toLowerCase().includes(ql) || (r.locus_name || '').toLowerCase().includes(ql) || (r.candidate_gene || '').toLowerCase().includes(ql) || (r.reference || '').toLowerCase().includes(ql)
    })
  }, [qtl, gwas, qParam, region, chrF, typeF, minLogP])
  const exportCsv = () => {
    if (!hits.length) return
    const cols = ['id', 'record_type', 'trait', 'chromosome', 'pos_bp', 'neg_log10_p', 'lod', 'pve', 'candidate_gene', 'reference']
    const lines = [cols.join(','), ...hits.slice(0, 5000).map((r) => cols.map((c) => `"${(r[c] || '').replace(/"/g, '""')}"`).join(','))]
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'MaizeQTLdb_search.csv'; a.click()
  }
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">Multi-Facet Maize Region, Gene &amp; Trait Search</h1>
        <form onSubmit={(e) => { e.preventDefault(); setParams(input.trim() ? { q: input.trim() } : {}) }} className="mt-3 flex flex-wrap gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Chr01:268-272 Mb | Zm00001eb054440 | tb1 | Grain length" className="flex-1 min-w-[240px] rounded-xl bg-white px-3 py-2 text-sm text-stone-900" />
          <button type="submit" className="rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-stone-950">Search</button>
          {region && <Link to={`/expression?q=${encodeURIComponent(qParam)}`} className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white">View RNA-seq</Link>}
        </form>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 text-xs dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-stone-400" />
          <select value={chrF} onChange={(e) => setChrF(e.target.value)} className="rounded-lg border px-2 py-1 dark:bg-stone-800"><option value="ALL">All Chr</option>{CHRS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          <select value={typeF} onChange={(e) => setTypeF(e.target.value)} className="rounded-lg border px-2 py-1 dark:bg-stone-800"><option value="ALL">QTL + GWAS</option><option value="GWAS">GWAS</option><option value="QTL">QTL</option></select>
          <select value={minLogP} onChange={(e) => setMinLogP(Number(e.target.value))} className="rounded-lg border px-2 py-1 dark:bg-stone-800"><option value={0}>Any -log10(P)</option><option value={5}>&ge;5</option><option value={8}>&ge;8</option></select>
        </div>
        <button onClick={exportCsv} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white"><Download className="h-3.5 w-3.5" /> CSV ({hits.length.toLocaleString()})</button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b text-left text-stone-500"><th className="py-2 pr-2">Type</th><th className="py-2 pr-2">Trait</th><th className="py-2 pr-2">Chr:Mb</th><th className="py-2 pr-2">-log10P/LOD</th><th className="py-2 pr-2">PVE%</th><th className="py-2 pr-2">Candidate</th><th className="py-2">Study</th></tr></thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {hits.slice(0, 100).map((r) => (
              <tr key={r.id}><td className="py-1.5 pr-2 font-bold">{r.record_type}</td><td className="py-1.5 pr-2">{r.trait}</td><td className="py-1.5 pr-2 font-mono">{r.chromosome}:{(parseInt(r.pos_bp || r.start_bp || '0', 10) / 1e6).toFixed(2)} Mb</td><td className="py-1.5 pr-2 font-mono">{r.neg_log10_p || r.lod || '—'}</td><td className="py-1.5 pr-2 font-mono">{r.pve || '—'}</td><td className="py-1.5 pr-2 font-mono text-amber-700">{r.candidate_gene || '—'}</td><td className="py-1.5 text-stone-500">{r.reference}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ExpressionPage() {
  const [params, setParams] = useSearchParams()
  const qParam = params.get('q') || 'Chr01:268-272 Mb'
  const [input, setInput] = useState(qParam)
  const [meta, setMeta] = useState<ExprMeta | null>(null)
  const [rows, setRows] = useState<ExprTuple[]>([])
  useEffect(() => { fetchJson<ExprMeta>('expression/meta.json').then(setMeta) }, [])
  useEffect(() => {
    setInput(qParam)
    const reg = parseRegion(qParam)
    if (reg) {
      fetchJson<ExprTuple[]>(`expression/${reg.chr}.json`).then((all) => setRows(all.filter((r) => r[2] >= reg.start && r[1] <= reg.end).sort((a, b) => b[6] - a[6])))
    }
  }, [qParam])
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">Maize Developmental RNA-seq Expression (EBI E-MTAB-3826)</h1>
        <p className="text-xs text-stone-300">43,459 B73 v5 genes across 6 tissues (Root, Tassel, Pollen, Ear, Embryo, Endosperm) with Yanai &tau; specificity.</p>
        <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) setParams({ q: input.trim() }) }} className="mt-3 flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 rounded-xl bg-white px-3 py-2 text-sm text-stone-900" />
          <button type="submit" className="rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-stone-950">Show TPM</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-stone-50 dark:bg-stone-800"><th className="px-3 py-2 text-left">B73 v5 Gene</th><th className="px-2 py-2 text-right">Max TPM</th><th className="px-2 py-2 text-right">&tau;</th>{meta?.tissues.map((t) => <th key={t.id} className="px-2 py-2 text-center">{t.label}</th>)}<th className="px-3 py-2 text-left">Annotation</th></tr></thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {rows.slice(0, 100).map((r) => (
              <tr key={r[0]}>
                <td className="px-3 py-2 font-mono font-bold text-amber-700 dark:text-amber-400">
                  <a href={`https://plants.ensembl.org/Zea_mays/Gene/Summary?g=${r[0]}`} target="_blank" rel="noreferrer" className="hover:underline">{r[0]}</a>
                  <a href={`${PGDD}/locus/gene/Zmay_${r[0]}`} target="_blank" rel="noreferrer" className="ml-1.5 rounded bg-amber-100 px-1 py-0.5 text-[10px] text-amber-900">PGDD</a>
                </td>
                <td className="px-2 py-2 text-right font-mono font-bold">{r[6]}</td>
                <td className="px-2 py-2 text-right font-mono text-stone-500">{(r[4] / 100).toFixed(2)}</td>
                {r[7].map((v, i) => <td key={i} style={{ backgroundColor: v > 0 ? `rgba(217,119,6,${Math.min(0.85, Math.log2(v + 1) / 8)})` : undefined }} className={`px-2 py-2 text-center font-mono ${v > 25 ? 'font-bold text-white' : ''}`}>{v > 0 ? v : '·'}</td>)}
                <td className="max-w-[240px] truncate px-3 py-2 text-stone-500">{r[8] || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CircosPage() {
  const [sum, setSum] = useState<Summary | null>(null)
  const [wins, setWins] = useState<Rec[]>([])
  const navigate = useNavigate()
  useEffect(() => { Promise.all([fetchJson<Summary>('summary.json'), fetchCsv('windows.csv')]).then(([s, w]) => { setSum(s); setWins(w) }) }, [])
  const polar = (cx: number, cy: number, r: number, a: number) => ({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) })
  const arc = (cx: number, cy: number, rO: number, rI: number, a0: number, a1: number) => {
    const l = a1 - a0 > Math.PI ? 1 : 0
    const p0 = polar(cx, cy, rO, a0), p1 = polar(cx, cy, rO, a1), p2 = polar(cx, cy, rI, a1), p3 = polar(cx, cy, rI, a0)
    return `M${p0.x},${p0.y} A${rO},${rO} 0 ${l} 1 ${p1.x},${p1.y} L${p2.x},${p2.y} A${rI},${rI} 0 ${l} 0 ${p3.x},${p3.y} Z`
  }
  const spans = useMemo(() => {
    if (!sum) return null
    const tot = sum.chromosomes.reduce((a, c) => a + sum.chr_lengths[c], 0)
    const gap = 0.035, avail = Math.PI * 2 - gap * sum.chromosomes.length
    let cur = -Math.PI / 2
    const out: Record<string, { a0: number; a1: number; len: number; col: string }> = {}
    sum.chromosomes.forEach((c, i) => { const sp = (sum.chr_lengths[c] / tot) * avail; out[c] = { a0: cur, a1: cur + sp, len: sum.chr_lengths[c], col: PALETTE[i % PALETTE.length] }; cur += sp + gap })
    return out
  }, [sum])
  const maxG = Math.max(1, ...wins.map((w) => parseInt(w.n_gwas || '0', 10)))
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">10-Chromosome Maize B73 v5 Circos Plot</h1>
        <p className="text-xs text-stone-300">Outer ideogram: Chr01–Chr10 · Red ticks: 55 Genomic Hotspots · Amber ring: GWAS density.</p>
      </div>
      <div className="flex justify-center rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
        {spans && (
          <svg viewBox="0 0 640 640" className="w-full max-w-[620px]">
            {Object.entries(spans).map(([c, sp]) => {
              const lp = polar(320, 320, 294, (sp.a0 + sp.a1) / 2)
              return (
                <g key={c} className="cursor-pointer" onClick={() => navigate(`/search?q=${c}:0-${(sp.len / 1e6).toFixed(0)} Mb`)}>
                  <path d={arc(320, 320, 276, 260, sp.a0, sp.a1)} fill={sp.col} />
                  <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle" className="fill-stone-700 text-[11px] font-bold dark:fill-stone-200">{c}</text>
                </g>
              )
            })}
            {wins.map((w, i) => {
              const sp = spans[w.chromosome]; if (!sp) return null
              const a0 = sp.a0 + ((parseFloat(w.start_mb) * 1e6) / sp.len) * (sp.a1 - sp.a0)
              const a1 = sp.a0 + ((parseFloat(w.end_mb) * 1e6) / sp.len) * (sp.a1 - sp.a0)
              const ng = parseInt(w.n_gwas || '0', 10)
              return (
                <g key={i}>
                  {ng > 0 && <path d={arc(320, 320, 200 + (ng / maxG) * 48, 200, a0, a1)} fill="#d97706" opacity={0.8} />}
                  {w.hotspot_id && <path d={arc(320, 320, 258, 251, a0, a1)} fill="#e11d48" />}
                </g>
              )
            })}
          </svg>
        )}
      </div>
    </div>
  )
}

function ConvertPage() {
  const LENS: Record<string, Record<string, number>> = {
    'B73_v5': { Chr01: 308.45, Chr02: 243.68, Chr03: 238.02, Chr04: 250.33, Chr05: 226.35, Chr06: 181.36, Chr07: 185.81, Chr08: 182.41, Chr09: 163.00, Chr10: 152.44 },
    'B73_v4': { Chr01: 307.04, Chr02: 244.44, Chr03: 235.67, Chr04: 246.99, Chr05: 223.90, Chr06: 174.03, Chr07: 182.38, Chr08: 181.12, Chr09: 159.77, Chr10: 150.98 },
    'B73_v3': { Chr01: 301.35, Chr02: 237.07, Chr03: 232.14, Chr04: 241.47, Chr05: 217.87, Chr06: 169.17, Chr07: 176.76, Chr08: 175.79, Chr09: 156.75, Chr10: 150.19 },
  }
  const [fromA, setFromA] = useState('B73_v4'); const [toA, setToA] = useState('B73_v5'); const [chr, setChr] = useState('Chr01'); const [s, setS] = useState('268'); const [e, setE] = useState('272')
  const ratio = LENS[toA][chr] / LENS[fromA][chr]
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">Maize B73 Assembly Converter (v3 &harr; v4 &harr; v5)</h1>
        <p className="text-xs text-stone-300">Proportional chromosome-length projection across B73 AGPv3, RefGen_v4, and Zm-B73-REFERENCE-NAM-5.0 (verify fine-mapping intervals via BLAST/MaizeGDB).</p>
      </div>
      <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-xs">
          <select value={fromA} onChange={(ev) => setFromA(ev.target.value)} className="rounded-lg border px-2 py-2 dark:bg-stone-800"><option value="B73_v3">B73 AGPv3</option><option value="B73_v4">B73 RefGen_v4</option><option value="B73_v5">B73 NAM v5.0</option></select>
          <select value={toA} onChange={(ev) => setToA(ev.target.value)} className="rounded-lg border px-2 py-2 dark:bg-stone-800"><option value="B73_v5">B73 NAM v5.0</option><option value="B73_v4">B73 RefGen_v4</option><option value="B73_v3">B73 AGPv3</option></select>
          <select value={chr} onChange={(ev) => setChr(ev.target.value)} className="rounded-lg border px-2 py-2 dark:bg-stone-800">{CHRS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          <input value={s} onChange={(ev) => setS(ev.target.value)} className="rounded-lg border px-2 py-2 font-mono dark:bg-stone-800" placeholder="Start Mb" />
          <input value={e} onChange={(ev) => setE(ev.target.value)} className="rounded-lg border px-2 py-2 font-mono dark:bg-stone-800" placeholder="End Mb" />
        </div>
        <div className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/40">
          <div className="text-xs font-bold text-amber-800 dark:text-amber-300">Projected {toA} Interval</div>
          <div className="mt-1 font-mono text-xl font-black">{chr}:{((parseFloat(s) || 0) * ratio).toFixed(3)}–{((parseFloat(e) || 0) * ratio).toFixed(3)} Mb</div>
          <div className="mt-2 flex gap-2">
            <Link to={`/search?q=${encodeURIComponent(`${chr}:${((parseFloat(s) || 0) * ratio).toFixed(2)}-${((parseFloat(e) || 0) * ratio).toFixed(2)} Mb`)}`} className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white">Search in MaizeQTLdb</Link>
            <Link to={`/expression?q=${encodeURIComponent(`${chr}:${((parseFloat(s) || 0) * ratio).toFixed(2)}-${((parseFloat(e) || 0) * ratio).toFixed(2)} Mb`)}`} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white">View Expression</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function SimpleTable({ title, file, cols }: { title: string; file: string; cols: [string, string][] }) {
  const [rows, setRows] = useState<Rec[]>([]); const [q, setQ] = useState('')
  useEffect(() => { fetchCsv(file).then(setRows) }, [file])
  const f = useMemo(() => rows.filter((r) => !q || Object.values(r).some((v) => (v || '').toLowerCase().includes(q.toLowerCase()))), [rows, q])
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">{title} ({f.length.toLocaleString()})</h1>
        <a href={dataUrl(file)} download className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-stone-950">Download CSV</a>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter..." className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs dark:border-stone-700 dark:bg-stone-900" />
      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-stone-50 text-left dark:bg-stone-800">{cols.map(([k, l]) => <th key={k} className="px-3 py-2">{l}</th>)}</tr></thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {f.slice(0, 120).map((r, i) => <tr key={i}>{cols.map(([k]) => <td key={k} className="max-w-[260px] truncate px-3 py-2">{r[k] || '—'}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const [dark, setDark] = useState(false)
  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])
  const nav = [
    ['/', 'Overview'], ['/search', 'Search'], ['/expression', 'Expression'], ['/circos', 'Circos'],
    ['/convert', 'Convert'], ['/gwas', 'GWAS'], ['/qtl', 'QTL'], ['/metaqtl', 'Meta-QTL'],
    ['/genes', 'Cloned Genes'], ['/literature', 'Literature'],
  ]
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <header className="sticky top-0 z-40 border-b border-amber-500/30 bg-stone-950 text-white shadow">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-black tracking-tight text-amber-400"><Sprout className="h-5 w-5" /> MaizeQTLdb <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] text-amber-200">B73 v5</span></Link>
          <nav className="flex flex-wrap items-center gap-1 text-xs">
            {nav.map(([to, lbl]) => (
              <Link key={to} to={to} className={`rounded-lg px-2.5 py-1.5 font-semibold ${pathname === to ? 'bg-amber-400 text-stone-950' : 'text-stone-300 hover:bg-stone-800'}`}>{lbl}</Link>
            ))}
            <button onClick={() => setDark((d) => !d)} className="ml-2 rounded-lg bg-stone-800 p-1.5 text-amber-300">{dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1400px] p-5">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/expression" element={<ExpressionPage />} />
          <Route path="/circos" element={<CircosPage />} />
          <Route path="/convert" element={<ConvertPage />} />
          <Route path="/gwas" element={<SimpleTable title="Maize GWAS Atlas (NGDC)" file="gwas.csv" cols={[['trait', 'Trait'], ['chromosome', 'Chr'], ['pos_bp', 'Pos (bp)'], ['neg_log10_p', '-log10P'], ['pve', 'PVE%'], ['candidate_gene', 'Candidate'], ['reference', 'Study']]} />} />
          <Route path="/qtl" element={<SimpleTable title="Open-Access Maize Linkage QTLs" file="qtl.csv" cols={[['locus_name', 'QTL'], ['trait', 'Trait'], ['chromosome', 'Chr'], ['start_bp', 'Start'], ['end_bp', 'End'], ['lod', 'LOD'], ['pve', 'PVE%'], ['reference', 'Study']]} />} />
          <Route path="/metaqtl" element={<SimpleTable title="Maize Physical Meta-QTLs" file="mqtl.csv" cols={[['mqtl_id', 'Meta-QTL'], ['trait', 'Trait'], ['chromosome', 'Chr'], ['position_mb', 'Peak Mb'], ['n_studies', 'Studies'], ['confidence', 'Confidence'], ['cloned_genes', 'Cloned Genes']]} />} />
          <Route path="/genes" element={<SimpleTable title="Curated Cloned Maize Genes (B73 v5)" file="cloned_genes.csv" cols={[['gene_symbol', 'Symbol'], ['gene_id', 'B73 v5 ID'], ['chromosome', 'Chr'], ['trait_category', 'Category'], ['function_summary', 'Function']]} />} />
          <Route path="/literature" element={<SimpleTable title="Zea Genus QTL/GWAS Literature" file="literature.csv" cols={[['year', 'Year'], ['study_type', 'Type'], ['first_author', 'Author'], ['title', 'Title'], ['journal', 'Journal'], ['pmid', 'PMID']]} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Routes, Route, Navigate, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts'
import { Download, ExternalLink, Filter, Search, Sprout } from 'lucide-react'
import { dataUrl, fetchCsv, fetchJson } from './lib/data'
import {
  ManhattanPage, SyntenyPage, PangenomePage, PedigreePage, LinkageMapsPage, MultiTraitPage,
} from './pages/SoybeanParityPages'

type Rec = Record<string, string>
type ExprTuple = [string, number, number, string, number, number, number, number[], string]
interface ExprMeta { accession: string; source_url: string; tissues: { id: string; label: string }[]; total_genes: number; expressed_genes: number }
interface Summary {
  counts: Record<string, number>
  chromosomes: string[]
  chr_lengths: Record<string, number>
  by_category: { category: string; qtl: number; gwas: number; total: number }[]
  by_chr: { chromosome: string; length_mb: number; qtl: number; gwas: number; total: number }[]
}

const PGDD = 'https://chibba.agtec.uga.edu'
const PALETTE = ['#b45309', '#d97706', '#ca8a04', '#65a30d', '#16a34a', '#0d9488', '#0284c7', '#4f46e5', '#9333ea', '#e11d48']

function PgddBanner() {
  const logo = `${import.meta.env.BASE_URL}images/logos/pgdd.png`
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white shadow-md">
      <div className="flex items-center gap-3.5">
        <img src={logo} alt="PGDD 2.0" className="h-11 w-11 rounded-xl bg-white p-1" />
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">PGDD 2.0 Comparative Genomics (Zmay)</div>
          <div className="text-sm font-bold">39,035 Verified Maize (Zea mays) Genes Linked to PGDD 2.0</div>
          <div className="text-xs text-stone-300">Explore whole-genome duplication &amp; syntenic QTL blocks against sorghum, rice, foxtail millet &amp; wheat.</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        {[['Sorbi', 'Sorghum'], ['Osat', 'Rice'], ['Sita', 'Foxtail Millet'], ['Triae', 'Wheat']].map(([c, n]) => (
          <a key={c} href={`${PGDD}/dotplot/?sp1=Zmay&sp2=${c}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 hover:bg-white/20">
            Zmay vs {n} <ExternalLink className="h-3 w-3" />
          </a>
        ))}
        <a href={`${PGDD}/riparian/?sp1=Zmay&sp2=Sorbi`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 font-bold text-stone-950 hover:bg-amber-300">
          Riparian <ExternalLink className="h-3 w-3" />
        </a>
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
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-stone-950 text-white shadow-xl">
        <img src={`${import.meta.env.BASE_URL}images/maize-hero.jpg`} alt="Zea mays" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="relative bg-gradient-to-r from-stone-950/90 via-amber-950/80 to-stone-950/60 p-8 sm:p-10">
          <div className="inline-flex rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200">
            Zea mays B73 RefGen_v5 &middot; NGDC GWAS Atlas &middot; EBI E-MTAB-3826 &middot; PGDD 2.0 (Zmay)
          </div>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">MaizeQTLdb: Curated Zea Genus QTL, GWAS, Meta-QTL &amp; Expression Portal</h1>
          <p className="mt-2 max-w-2xl text-sm text-amber-100/90">
            Integrating <strong>{(c.total_records || 30527).toLocaleString()}</strong> curated maize loci,{' '}
            <strong>{(c.mqtl || 1918).toLocaleString()}</strong> physical Meta-QTLs, <strong>{c.hotspots || 55}</strong> genomic hotspots,{' '}
            <strong>{(c.reference_genes || 43459).toLocaleString()}</strong> B73 v5 expression profiles, and{' '}
            <strong>{(c.papers_indexed || 1134).toLocaleString()}</strong> Zea publications.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`) }} className="mt-5 flex max-w-2xl flex-wrap gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Chr01:265-275 Mb, tb1, ZCN8, Zm00001eb..., drought, kernel..." className="flex-1 min-w-[240px] rounded-xl bg-white px-4 py-3 text-sm text-stone-900" />
            <button type="submit" className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-extrabold text-stone-950 hover:bg-amber-400">Search Maize</button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {[
          ['Curated Loci', (c.total_records || 0).toLocaleString(), `${(c.gwas || 0).toLocaleString()} GWAS · ${c.qtl || 0} QTL`],
          ['Physical Meta-QTLs', (c.mqtl || 0).toLocaleString(), `${c.mqtl_high_conf || 0} High-Conf`],
          ['Hotspots', String(c.hotspots || 0), '2 Mb multi-study'],
          ['RNA-seq Profiles', (c.reference_genes || 0).toLocaleString(), 'EBI E-MTAB-3826'],
          ['PGDD 2.0 (Zmay)', '39,035', 'Verified synteny'],
          ['Zea Literature', (c.papers_indexed || 0).toLocaleString(), `${c.harmonized_traits || 0} traits`],
        ].map(([l, v, sub]) => (
          <div key={l} className="rounded-2xl border border-amber-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="text-2xl font-black text-amber-700 dark:text-amber-400">{v}</div>
            <div className="text-xs font-bold">{l}</div>
            <div className="text-[11px] text-stone-500">{sub}</div>
          </div>
        ))}
      </div>

      <PgddBanner />

      {sum && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-amber-200/70 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="mb-3 text-sm font-bold">Loci by Trait Category</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sum.by_category} layout="vertical"><XAxis type="number" tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="category" width={155} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="gwas" stackId="a" fill="#d97706" name="GWAS" /><Bar dataKey="qtl" stackId="a" fill="#b91c1c" name="QTL" /></BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-2xl border border-amber-200/70 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="mb-3 text-sm font-bold">10-Chromosome B73 v5 Distribution</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sum.by_chr}><XAxis dataKey="chromosome" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="total" fill="#b45309">{sum.by_chr.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}</Bar></BarChart>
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
  const [chr, setChr] = useState('ALL'); const [cat, setCat] = useState('ALL'); const [typeF, setTypeF] = useState('ALL')
  const [loci, setLoci] = useState<Rec[]>([])
  useEffect(() => { fetchCsv('loci.csv').then(setLoci) }, [])
  useEffect(() => { setInput(qParam) }, [qParam])
  const cats = useMemo(() => ['ALL', ...Array.from(new Set(loci.map((r) => r.trait_category)))], [loci])
  const hits = useMemo(() => {
    const ql = qParam.trim().toLowerCase()
    const reg = ql.match(/^(?:chr)?0?(\d{1,2})\s*:\s*(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/i)
    return loci.filter((r) => {
      if (chr !== 'ALL' && r.chromosome !== chr) return false
      if (cat !== 'ALL' && r.trait_category !== cat) return false
      if (typeF !== 'ALL' && r.record_type !== typeF) return false
      if (!ql) return true
      if (reg) {
        const c = `Chr${reg[1].padStart(2, '0')}`, s = parseFloat(reg[2]), e = parseFloat(reg[3]), p = parseFloat(r.position_mb || '-1')
        return r.chromosome === c && p >= s && p <= e
      }
      return (r.trait || '').toLowerCase().includes(ql) || (r.locus_name || '').toLowerCase().includes(ql) || (r.candidate_gene || '').toLowerCase().includes(ql) || (r.reference || '').toLowerCase().includes(ql) || (r.chromosome || '').toLowerCase().includes(ql)
    })
  }, [loci, qParam, chr, cat, typeF])
  const exportCsv = () => {
    if (!hits.length) return
    const cols = Object.keys(hits[0])
    const lines = [cols.join(','), ...hits.slice(0, 5000).map((r) => cols.map((c) => `"${(r[c] || '').replace(/"/g, '""')}"`).join(','))]
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'MaizeQTLdb_filtered.csv'; a.click()
  }
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">Maize Multi-Facet Search ({hits.length.toLocaleString()} hits)</h1>
        <form onSubmit={(e) => { e.preventDefault(); setParams(input.trim() ? { q: input.trim() } : {}) }} className="mt-3 flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Chr01:265-275 Mb, kernel weight, Zm00001eb..., flowering..." className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-sm text-stone-900" />
          </div>
          <button type="submit" className="rounded-xl bg-amber-500 px-5 py-2 text-sm font-bold text-stone-950">Search</button>
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-4 py-2 text-xs font-bold hover:bg-white/25"><Download className="h-3.5 w-3.5" /> CSV</button>
        </form>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3 text-xs dark:border-stone-800 dark:bg-stone-900">
        <Filter className="h-3.5 w-3.5 text-stone-400" />
        <select value={chr} onChange={(e) => setChr(e.target.value)} className="rounded-lg border px-2 py-1 dark:bg-stone-800"><option value="ALL">All Chr</option>{Array.from({ length: 10 }, (_, i) => `Chr${String(i + 1).padStart(2, '0')}`).map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-lg border px-2 py-1 dark:bg-stone-800">{cats.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>)}</select>
        <select value={typeF} onChange={(e) => setTypeF(e.target.value)} className="rounded-lg border px-2 py-1 dark:bg-stone-800"><option value="ALL">QTL + GWAS</option><option value="GWAS">GWAS</option><option value="QTL">QTL</option></select>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-white dark:border-stone-800 dark:bg-stone-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-amber-50/70 text-left dark:bg-stone-800"><th className="px-3 py-2">Type</th><th className="px-3 py-2">Trait</th><th className="px-3 py-2">Chr</th><th className="px-3 py-2">Mb</th><th className="px-3 py-2">LOD/-logP</th><th className="px-3 py-2">PVE%</th><th className="px-3 py-2">Candidate</th><th className="px-3 py-2">Study</th></tr></thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {hits.slice(0, 120).map((r) => (
              <tr key={r.id}><td className="px-3 py-2 font-bold text-amber-800">{r.record_type}</td><td className="px-3 py-2">{r.trait}</td><td className="px-3 py-2 font-mono">{r.chromosome}</td><td className="px-3 py-2 font-mono">{r.position_mb}</td><td className="px-3 py-2 font-mono">{r.stat || '—'}</td><td className="px-3 py-2 font-mono">{r.pve || '—'}</td><td className="px-3 py-2 font-mono text-rose-700">{r.candidate_gene || '—'}</td><td className="px-3 py-2 text-stone-500">{r.reference}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TraitAtlasPage() {
  const [sum, setSum] = useState<Summary | null>(null)
  const [wins, setWins] = useState<Rec[]>([])
  const [selectedCat, setSelectedCat] = useState('')
  const [loci, setLoci] = useState<Rec[]>([])
  useEffect(() => {
    Promise.all([fetchJson<Summary>('summary.json'), fetchCsv('windows.csv'), fetchCsv('loci.csv')]).then(([s, w, l]) => {
      setSum(s); setWins(w); setLoci(l); setSelectedCat(s.by_category[0]?.category || '')
    })
  }, [])
  const topTraits = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of loci) {
      if (selectedCat && r.trait_category !== selectedCat) continue
      m.set(r.trait, (m.get(r.trait) || 0) + 1)
    }
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([trait, count]) => ({ trait: trait.slice(0, 26), count }))
  }, [loci, selectedCat])
  const pleioBins = useMemo(() => wins.filter((w) => parseInt(w.n_studies || '0', 10) >= 8).sort((a, b) => parseInt(b.n_records, 10) - parseInt(a.n_records, 10)).slice(0, 15), [wins])

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">SSBP-Style Maize Trait-QTL &amp; 2 Mb Pleiotropy Atlas</h1>
        <p className="text-xs text-amber-200">Interactive category-to-trait drilldown and chromosomal pleiotropic hotspot ranking across B73 v5.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {sum?.by_category.map((c) => (
          <button key={c.category} onClick={() => setSelectedCat(c.category)} className={`rounded-full px-3 py-1 text-xs font-bold ${selectedCat === c.category ? 'bg-amber-600 text-white' : 'border bg-white text-stone-700 hover:bg-amber-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300'}`}>
            {c.category} ({c.total.toLocaleString()})
          </button>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="mb-3 text-sm font-bold">Top Traits in {selectedCat}</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTraits} layout="vertical"><XAxis type="number" tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="trait" width={170} tick={{ fontSize: 10 }} /><Tooltip /><Legend /><Bar dataKey="count" fill="#b45309" name="Loci" /></BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl border bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="mb-3 text-sm font-bold">Top 2 Mb Pleiotropic Hotspots (B73 v5)</h2>
          <div className="space-y-2 text-xs">
            {pleioBins.map((w, i) => (
              <Link key={i} to={`/search?q=${w.chromosome}:${w.start_mb}-${w.end_mb}`} className="flex items-center justify-between rounded-xl bg-amber-50/70 px-3 py-2 hover:bg-amber-100 dark:bg-stone-800">
                <span className="font-mono font-bold text-amber-800 dark:text-amber-300">{w.chromosome}:{w.start_mb}–{w.end_mb} Mb</span>
                <span className="font-mono">{w.n_records} loci &middot; {w.n_studies} studies</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function GenomeMapPage() {
  const [sum, setSum] = useState<Summary | null>(null)
  const [wins, setWins] = useState<Rec[]>([])
  const [selected, setSelected] = useState<Rec | null>(null)
  useEffect(() => { Promise.all([fetchJson<Summary>('summary.json'), fetchCsv('windows.csv')]).then(([s, w]) => { setSum(s); setWins(w) }) }, [])
  const maxN = Math.max(1, ...wins.map((w) => parseInt(w.n_records || '0', 10)))
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">10-Chromosome B73 RefGen_v5 Genome Density Map</h1>
        <p className="text-xs text-amber-200">Click any 2 Mb genomic bin to inspect its locus density and jump directly to Search or Expression.</p>
      </div>
      <div className="rounded-2xl border bg-white p-5 space-y-3 dark:border-stone-800 dark:bg-stone-900">
        {sum?.chromosomes.map((c) => {
          const cw = wins.filter((w) => w.chromosome === c)
          return (
            <div key={c} className="flex items-center gap-3">
              <div className="w-14 font-mono text-xs font-bold">{c}</div>
              <div className="flex flex-1 gap-[1px] overflow-hidden rounded bg-stone-100 p-0.5 dark:bg-stone-800">
                {cw.map((w, i) => {
                  const n = parseInt(w.n_records || '0', 10)
                  const bg = w.hotspot_id ? '#e11d48' : n > 0 ? `rgba(180,83,9,${Math.max(0.18, Math.min(0.95, n / (maxN * 0.6)))})` : 'transparent'
                  return <button key={i} onClick={() => setSelected(w)} title={`${c}:${w.start_mb}-${w.end_mb} Mb (${n} loci)`} style={{ backgroundColor: bg }} className="h-5 flex-1 hover:ring-1 hover:ring-stone-900" />
                })}
              </div>
              <div className="w-16 text-right font-mono text-[11px] text-stone-500">{(sum.chr_lengths[c] / 1e6).toFixed(0)} Mb</div>
            </div>
          )
        })}
      </div>
      {selected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs dark:border-amber-800 dark:bg-stone-900">
          <div>
            <div className="font-mono text-sm font-black text-amber-800 dark:text-amber-300">{selected.chromosome}:{selected.start_mb}–{selected.end_mb} Mb</div>
            <div>{selected.n_records} loci ({selected.n_gwas} GWAS, {selected.n_qtl} QTL) across {selected.n_studies} studies {selected.hotspot_id ? `· Hotspot ${selected.hotspot_id}` : ''}</div>
          </div>
          <Link to={`/search?q=${selected.chromosome}:${selected.start_mb}-${selected.end_mb}`} className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white">Inspect Loci &rarr;</Link>
        </div>
      )}
    </div>
  )
}

function ExpressionPage() {
  const [chr, setChr] = useState('Chr01')
  const [meta, setMeta] = useState<ExprMeta | null>(null)
  const [rows, setRows] = useState<ExprTuple[]>([])
  const [q, setQ] = useState('')
  useEffect(() => { fetchJson<ExprMeta>('expression/meta.json').then(setMeta) }, [])
  useEffect(() => { fetchJson<ExprTuple[]>(`expression/${chr}.json`).then(setRows) }, [chr])
  const filtered = useMemo(() => rows.filter((r) => r[6] >= 5 && (!q || r[0].toLowerCase().includes(q.toLowerCase()) || r[8].toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b[6] - a[6]), [rows, q])
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <div>
          <h1 className="text-xl font-bold">Maize Developmental RNA-seq Expression (EBI E-MTAB-3826)</h1>
          <p className="text-xs text-amber-200">{meta?.total_genes.toLocaleString()} B73 v5 genes ({meta?.expressed_genes.toLocaleString()} &ge;1 TPM) across {meta?.tissues.length} tissues.</p>
        </div>
        <div className="flex gap-2">
          <select value={chr} onChange={(e) => setChr(e.target.value)} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-stone-900">
            {Array.from({ length: 10 }, (_, i) => `Chr${String(i + 1).padStart(2, '0')}`).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gene ID / keyword..." className="rounded-lg bg-white px-3 py-1.5 text-xs text-stone-900" />
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-white dark:border-stone-800 dark:bg-stone-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-amber-50/70 dark:bg-stone-800"><th className="px-3 py-2 text-left">B73 v5 Gene</th><th className="px-2 py-2 text-right">Mb</th><th className="px-2 py-2 text-right">Max TPM</th><th className="px-2 py-2 text-right">&tau;</th>{meta?.tissues.map((t) => <th key={t.id} className="px-2 py-2 text-center">{t.label}</th>)}</tr></thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {filtered.slice(0, 80).map((r) => (
              <tr key={r[0]}>
                <td className="px-3 py-2 font-mono font-bold text-amber-800">{r[0]}</td>
                <td className="px-2 py-2 text-right font-mono">{(r[1] / 1e6).toFixed(2)}</td>
                <td className="px-2 py-2 text-right font-mono">{r[6]}</td>
                <td className="px-2 py-2 text-right font-mono">{(r[4] / 100).toFixed(2)}</td>
                {r[7].map((v, i) => <td key={i} style={{ backgroundColor: v > 0 ? `rgba(180,83,9,${Math.min(0.85, Math.log2(v + 1) / 8)})` : undefined }} className={`px-2 py-2 text-center font-mono ${v > 25 ? 'font-bold text-white' : ''}`}>{v > 0 ? v : '·'}</td>)}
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
  const maxR = Math.max(1, ...wins.map((w) => parseInt(w.n_records || '0', 10)))
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">10-Chromosome Maize B73 RefGen_v5 Circos</h1>
        <p className="text-xs text-amber-200">2 Mb QTL/GWAS density histograms (amber) + multi-study genomic hotspots (crimson). Click any chromosome to filter.</p>
      </div>
      <div className="flex justify-center rounded-2xl border bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
        {spans && (
          <svg viewBox="0 0 640 640" className="w-full max-w-[600px]">
            {Object.entries(spans).map(([c, sp]) => {
              const lp = polar(320, 320, 292, (sp.a0 + sp.a1) / 2)
              return (
                <g key={c} className="cursor-pointer" onClick={() => navigate(`/search?q=${c}`)}>
                  <path d={arc(320, 320, 274, 258, sp.a0, sp.a1)} fill={sp.col} />
                  <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle" className="fill-stone-700 text-[11px] font-bold dark:fill-stone-200">{c}</text>
                </g>
              )
            })}
            {wins.map((w, i) => {
              const sp = spans[w.chromosome]; if (!sp) return null
              const a0 = sp.a0 + ((parseFloat(w.start_mb) * 1e6) / sp.len) * (sp.a1 - sp.a0)
              const a1 = sp.a0 + ((parseFloat(w.end_mb) * 1e6) / sp.len) * (sp.a1 - sp.a0)
              const n = parseInt(w.n_records || '0', 10)
              return (
                <g key={i}>
                  {n > 0 && <path d={arc(320, 320, 195 + (n / maxR) * 52, 195, a0, a1)} fill="#d97706" opacity={0.85} />}
                  {w.hotspot_id && <path d={arc(320, 320, 256, 249, a0, a1)} fill="#e11d48" />}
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
    B73_v5: { Chr01: 308.45, Chr02: 243.68, Chr03: 238.02, Chr04: 250.33, Chr05: 226.35, Chr06: 181.36, Chr07: 185.81, Chr08: 182.41, Chr09: 163.00, Chr10: 152.44 },
    B73_v4: { Chr01: 307.04, Chr02: 244.44, Chr03: 235.67, Chr04: 246.99, Chr05: 223.90, Chr06: 174.03, Chr07: 182.38, Chr08: 181.12, Chr09: 159.77, Chr10: 150.98 },
    B73_v3: { Chr01: 301.35, Chr02: 237.07, Chr03: 232.14, Chr04: 241.47, Chr05: 217.87, Chr06: 169.17, Chr07: 176.76, Chr08: 175.79, Chr09: 156.75, Chr10: 150.19 },
    Mo17_CAU2: { Chr01: 305.50, Chr02: 242.10, Chr03: 236.40, Chr04: 248.90, Chr05: 224.80, Chr06: 179.20, Chr07: 184.10, Chr08: 180.60, Chr09: 161.20, Chr10: 151.10 },
  }
  const [fromA, setFromA] = useState('B73_v4'); const [toA, setToA] = useState('B73_v5'); const [chr, setChr] = useState('Chr01'); const [s, setS] = useState('268.0'); const [e, setE] = useState('272.0')
  const ratio = LENS[toA][chr] / LENS[fromA][chr]
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">Maize Assembly Converter (B73 v3 &harr; v4 &harr; v5 &harr; Mo17)</h1>
      </div>
      <div className="rounded-2xl border bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-xs">
          <select value={fromA} onChange={(ev) => setFromA(ev.target.value)} className="rounded-lg border px-2 py-2 dark:bg-stone-800">{Object.keys(LENS).map((k) => <option key={k} value={k}>{k}</option>)}</select>
          <select value={toA} onChange={(ev) => setToA(ev.target.value)} className="rounded-lg border px-2 py-2 dark:bg-stone-800">{Object.keys(LENS).map((k) => <option key={k} value={k}>{k}</option>)}</select>
          <select value={chr} onChange={(ev) => setChr(ev.target.value)} className="rounded-lg border px-2 py-2 dark:bg-stone-800">{Object.keys(LENS.B73_v5).map((c) => <option key={c} value={c}>{c}</option>)}</select>
          <input value={s} onChange={(ev) => setS(ev.target.value)} className="rounded-lg border px-2 py-2 font-mono dark:bg-stone-800" />
          <input value={e} onChange={(ev) => setE(ev.target.value)} className="rounded-lg border px-2 py-2 font-mono dark:bg-stone-800" />
        </div>
        <div className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-stone-800">
          <div className="text-xs font-bold text-amber-800 dark:text-amber-300">Projected {toA} Interval (proportional scaling)</div>
          <div className="mt-1 font-mono text-xl font-black">{chr}:{((parseFloat(s) || 0) * ratio).toFixed(3)}–{((parseFloat(e) || 0) * ratio).toFixed(3)} Mb</div>
        </div>
      </div>
    </div>
  )
}

function SimpleTable({ title, file, cols }: { title: string; file: string; cols: [string, string][] }) {
  const [rows, setRows] = useState<Rec[]>([]); const [q, setQ] = useState('')
  useEffect(() => { fetchCsv(file).then(setRows) }, [file])
  const f = rows.filter((r) => !q || Object.values(r).some((v) => (v || '').toLowerCase().includes(q.toLowerCase())))
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">{title} ({f.length.toLocaleString()})</h1>
        <a href={dataUrl(file)} download className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-stone-950">Download CSV</a>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter..." className="w-full rounded-xl border bg-white px-3 py-2 text-xs dark:bg-stone-900" />
      <div className="overflow-x-auto rounded-2xl border bg-white dark:border-stone-800 dark:bg-stone-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-amber-50/70 text-left dark:bg-stone-800">{cols.map(([k, l]) => <th key={k} className="px-3 py-2">{l}</th>)}</tr></thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">{f.slice(0, 150).map((r, i) => <tr key={i}>{cols.map(([k]) => <td key={k} className="max-w-[280px] truncate px-3 py-2">{r[k] || '—'}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}

function DownloadsPage() {
  const files = [
    ['loci.csv', 'All 30,527 Harmonized Maize QTL & GWAS Loci'],
    ['mqtl.csv', '1,918 Physical Meta-QTLs (B73 RefGen_v5)'],
    ['hotspots.csv', '55 Multi-Study Genomic Hotspots (2 Mb)'],
    ['cloned_genes.csv', 'Curated Landmark Cloned Maize Genes'],
    ['literature.csv', '1,134 Indexed Zea Genus Publications'],
    ['pgdd_zmay.json', 'PGDD 2.0 Verified Zmay Synteny Index'],
  ]
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">Bulk Downloads &amp; Useful Maize Resources</h1>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {files.map(([f, desc]) => (
          <a key={f} href={dataUrl(f)} download className="flex items-center justify-between rounded-2xl border bg-white p-4 text-xs hover:border-amber-400 dark:border-stone-800 dark:bg-stone-900">
            <div><div className="font-mono font-bold text-amber-800">{f}</div><div className="text-stone-500">{desc}</div></div>
            <Download className="h-4 w-4 text-amber-600" />
          </a>
        ))}
      </div>
      <PgddBanner />
    </div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const nav = [
    ['/', 'Home'], ['/search', 'Search'], ['/manhattan', 'Manhattan'], ['/circos', 'Circos'],
    ['/expression', 'Expression'], ['/pedigree', 'Pedigree'], ['/pangenome', 'Pangenome'],
    ['/synteny', 'Synteny'], ['/linkage-maps', 'Linkage Maps'], ['/multi-trait', 'Multi-Trait'],
    ['/trait-atlas', 'Trait Atlas'], ['/genome-map', 'Genome Map'], ['/convert', 'Convert'],
    ['/metaqtl', 'Meta-QTL'], ['/hotspots', 'Hotspots'], ['/genes', 'Cloned Genes'], ['/literature', 'Literature'], ['/downloads', 'Downloads'],
  ]
  return (
    <div className="min-h-screen bg-amber-50/30 dark:bg-stone-950">
      <header className="sticky top-0 z-40 border-b border-amber-200/70 bg-white/95 backdrop-blur dark:border-stone-800 dark:bg-stone-900/95">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-black text-amber-800 dark:text-amber-400"><Sprout className="h-5 w-5" /> MaizeQTLdb <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-900">B73 v5</span></Link>
          <nav className="flex flex-wrap gap-1 text-xs font-semibold">
            {nav.map(([to, l]) => (
              <Link key={to} to={to} className={`rounded-lg px-2.5 py-1.5 ${pathname === to ? 'bg-amber-600 text-white' : 'text-stone-600 hover:bg-amber-100 dark:text-stone-300'}`}>{l}</Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] p-5">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/manhattan" element={<ManhattanPage />} />
          <Route path="/pedigree" element={<PedigreePage />} />
          <Route path="/pangenome" element={<PangenomePage />} />
          <Route path="/synteny" element={<SyntenyPage />} />
          <Route path="/linkage-maps" element={<LinkageMapsPage />} />
          <Route path="/multi-trait" element={<MultiTraitPage />} />
          <Route path="/expression" element={<ExpressionPage />} />
          <Route path="/circos" element={<CircosPage />} />
          <Route path="/trait-atlas" element={<TraitAtlasPage />} />
          <Route path="/genome-map" element={<GenomeMapPage />} />
          <Route path="/convert" element={<ConvertPage />} />
          <Route path="/metaqtl" element={<SimpleTable title="Physical Meta-QTLs (B73 v5)" file="mqtl.csv" cols={[['mqtl_id', 'Meta-QTL'], ['trait', 'Trait'], ['chromosome', 'Chr'], ['position_mb', 'Peak Mb'], ['n_studies', 'Studies'], ['n_records', 'Loci'], ['confidence', 'Confidence']]} />} />
          <Route path="/hotspots" element={<SimpleTable title="2 Mb Multi-Study Maize Hotspots" file="hotspots.csv" cols={[['hotspot_id', 'Hotspot'], ['chromosome', 'Chr'], ['start_mb', 'Start Mb'], ['end_mb', 'End Mb'], ['n_records', 'Loci'], ['n_studies', 'Studies'], ['top_traits', 'Top Traits']]} />} />
          <Route path="/genes" element={<SimpleTable title="Curated Cloned Maize Genes" file="cloned_genes.csv" cols={[['gene_symbol', 'Symbol'], ['gene_id', 'B73 v5 ID'], ['chromosome', 'Chr'], ['position_mb', 'Mb'], ['trait', 'Trait'], ['function_summary', 'Function']]} />} />
          <Route path="/literature" element={<SimpleTable title="Zea Genus Literature Index" file="literature.csv" cols={[['year', 'Year'], ['study_type', 'Type'], ['first_author', 'Author'], ['title', 'Title'], ['journal', 'Journal'], ['pmid', 'PMID']]} />} />
          <Route path="/downloads" element={<DownloadsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, GitBranch, Layers, Network, Search } from 'lucide-react'
import { dataUrl, fetchCsv } from '../lib/data'

type Rec = Record<string, string>
const PGDD = 'https://chibba.agtec.uga.edu'
const PALETTE = ['#b45309', '#d97706', '#ca8a04', '#65a30d', '#16a34a', '#0d9488', '#0284c7', '#4f46e5', '#9333ea', '#e11d48']

export function ManhattanPage() {
  const [loci, setLoci] = useState<Rec[]>([])
  const [cat, setCat] = useState('ALL')
  const [thresh, setThresh] = useState(5)
  const [hovered, setHovered] = useState<Rec | null>(null)
  useEffect(() => { fetchCsv('loci.csv').then(setLoci) }, [])
  const cats = useMemo(() => ['ALL', ...Array.from(new Set(loci.map((r) => r.trait_category)))], [loci])
  const pts = useMemo(() => {
    const chrs = Array.from({ length: 10 }, (_, i) => `Chr${String(i + 1).padStart(2, '0')}`)
    const out: { x: number; y: number; col: string; rec: Rec }[] = []
    const filtered = loci.filter((r) => (cat === 'ALL' || r.trait_category === cat) && r.chromosome && r.position_mb)
    const step = Math.max(1, Math.floor(filtered.length / 1800))
    for (let i = 0; i < filtered.length; i += step) {
      const r = filtered[i]
      const ci = chrs.indexOf(r.chromosome)
      if (ci < 0) continue
      const p = parseFloat(r.position_mb) || 0
      const sv = parseFloat(r.stat || '4')
      const y = Math.min(25, Math.max(2, isNaN(sv) ? 4 : sv > 30 ? Math.min(25, Math.log10(sv) * 5) : sv))
      out.push({ x: ci * 54 + Math.min(52, p / 6), y, col: PALETTE[ci % PALETTE.length], rec: r })
    }
    return out
  }, [loci, cat])

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">Maize Genome-Wide Manhattan Plot (B73 RefGen_v5)</h1>
        <p className="text-xs text-amber-200">Interactive 10-chromosome GWAS &amp; QTL significance landscape across {loci.length.toLocaleString()} loci.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3 text-xs dark:border-stone-800 dark:bg-stone-900">
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:bg-stone-800">
          {cats.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Trait Categories' : c}</option>)}
        </select>
        <label className="flex items-center gap-2">Threshold (-log10P / LOD &ge; {thresh}):
          <input type="range" min={3} max={15} value={thresh} onChange={(e) => setThresh(Number(e.target.value))} />
        </label>
        <span className="ml-auto text-stone-500">Showing {pts.length.toLocaleString()} plotted signals</span>
      </div>
      <div className="rounded-2xl border bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
        <svg viewBox="0 0 600 260" className="w-full h-72">
          <line x1="35" y1={230 - (thresh / 25) * 210} x2="585" y2={230 - (thresh / 25) * 210} stroke="#e11d48" strokeDasharray="4 4" strokeWidth="1" />
          {pts.map((p, i) => (
            <circle key={i} cx={35 + (p.x / 540) * 545} cy={230 - (p.y / 25) * 210} r={p.y >= thresh ? 2.6 : 1.5} fill={p.col} opacity={p.y >= thresh ? 0.85 : 0.3} className="cursor-pointer" onMouseEnter={() => setHovered(p.rec)} />
          ))}
          {Array.from({ length: 10 }, (_, i) => (
            <text key={i} x={35 + ((i * 54 + 27) / 540) * 545} y={248} textAnchor="middle" className="fill-stone-500 text-[9px] font-bold">Chr{i + 1}</text>
          ))}
        </svg>
        {hovered && (
          <div className="mt-2 rounded-xl bg-amber-50 p-3 text-xs dark:bg-stone-800">
            <strong>{hovered.trait}</strong> &middot; {hovered.chromosome}:{hovered.position_mb} Mb &middot; Stat: {hovered.stat || '—'} &middot; {hovered.record_type} &middot; {hovered.reference}
          </div>
        )}
      </div>
    </div>
  )
}

export function SyntenyPage() {
  const [gene, setGene] = useState('Zm00001eb054440')
  const comparisons = [
    ['Sorbi', 'Sorghum bicolor (BTx623)'],
    ['Osat', 'Oryza sativa (Rice)'],
    ['Sita', 'Setaria italica (Foxtail Millet)'],
    ['Triae', 'Triticum aestivum (Wheat)'],
    ['Hvul', 'Hordeum vulgare (Barley)'],
    ['Gmax', 'Glycine max (Soybean)'],
  ]
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Network className="h-5 w-5 text-amber-400" /> Cross-Species Synteny Search (PGDD 2.0 · Zmay)</h1>
        <p className="mt-1 text-xs text-amber-200">39,035 verified Zea mays genes linked to PGDD 2.0 ancient tetraploidy, sorghum collinearity &amp; microsynteny.</p>
      </div>
      <div className="rounded-2xl border bg-white p-5 space-y-4 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-wrap gap-2">
          <input value={gene} onChange={(e) => setGene(e.target.value)} placeholder="Enter B73 v5 gene ID (e.g. Zm00001eb054440 for tb1)" className="flex-1 min-w-[240px] rounded-xl border px-3 py-2 font-mono text-xs dark:bg-stone-800" />
          <a href={`${PGDD}/local-synteny?gene=${encodeURIComponent(gene)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-500">
            PGDD Local Synteny <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a href={`${PGDD}/multisynteny`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600">
            Multi-Synteny <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {comparisons.map(([code, label]) => (
            <div key={code} className="rounded-xl border p-4 text-xs dark:border-stone-800">
              <div className="font-bold text-amber-900 dark:text-amber-300">Maize (Zmay) vs {label}</div>
              <div className="mt-2 flex gap-2">
                <a href={`${PGDD}/dotplot/?sp1=Zmay&sp2=${code}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100">Dotplot <ExternalLink className="h-3 w-3" /></a>
                <a href={`${PGDD}/riparian/?sp1=Zmay&sp2=${code}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-900 hover:bg-rose-100">Riparian <ExternalLink className="h-3 w-3" /></a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function PangenomePage() {
  const genomes = [
    ['Zea Genus Pangenome (PGDD 2.0)', `${PGDD}/pangenome/genus/Zea`, 'Pan-Zea core, shell & cloud gene families across 26 NAM founders and teosinte relatives.'],
    ['Zea mays Species Pangenome', `${PGDD}/pangenome/genus/Zea_mays`, 'B73, Mo17, PH207, W22 & NAM structural variation and PAV catalog on PGDD 2.0.'],
    ['Zea diploperennis Wild Relative Pangenome', `${PGDD}/pangenome/genus/Zea_diploperennis`, 'Perennial teosinte wild relative structural blocks and disease-resistance donors.'],
    ['PGDD 2.0 All Maize Genomes Browser', `${PGDD}/genomes?q=Zea`, 'Browse all Zea assemblies indexed in PGDD 2.0.'],
  ]
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Layers className="h-5 w-5 text-amber-400" /> Zea Pangenome Explorer (PGDD 2.0 Connected)</h1>
        <p className="mt-1 text-xs text-amber-200">Direct integration with PGDD 2.0 Zea &amp; Zea mays Pangenomes, NAM founder assemblies, and presence-absence variation.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {genomes.map(([title, url, desc]) => (
          <a key={title} href={url} target="_blank" rel="noreferrer" className="group rounded-2xl border bg-white p-5 shadow-sm transition hover:border-amber-400 dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center justify-between">
              <div className="font-bold text-amber-950 group-hover:text-amber-700 dark:text-amber-300">{title}</div>
              <ExternalLink className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1.5 text-xs text-stone-600 dark:text-stone-400">{desc}</p>
          </a>
        ))}
      </div>
    </div>
  )
}

export function PedigreePage() {
  const [rows, setRows] = useState<Rec[]>([])
  const [q, setQ] = useState('')
  const [grp, setGrp] = useState('ALL')
  const [selected, setSelected] = useState<Rec | null>(null)
  useEffect(() => { fetchCsv('pedigrees.csv').then((d) => { setRows(d); setSelected(d.find((x) => x.cultivar === 'B73') || d[0] || null) }) }, [])
  const groups = useMemo(() => ['ALL', ...Array.from(new Set(rows.map((r) => r.group_type)))], [rows])
  const filtered = useMemo(() => rows.filter((r) => (grp === 'ALL' || r.group_type === grp) && (!q || Object.values(r).some((v) => (v || '').toLowerCase().includes(q.toLowerCase())))), [rows, grp, q])
  const descendants = useMemo(() => {
    if (!selected) return []
    const nm = selected.cultivar.split(' (')[0].toLowerCase()
    return rows.filter((r) => r.female_parent.toLowerCase().includes(nm) || r.male_parent.toLowerCase().includes(nm))
  }, [rows, selected])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <div>
          <h1 className="text-xl font-bold">Global Maize Inbred &amp; NAM Pedigree Explorer ({rows.length} landmark lines)</h1>
          <p className="text-xs text-amber-200">US BSSS / Lancaster / Iodent / ex-PVP, all 26 NAM founders, CIMMYT tropical, China (Zhengdan 958 / Huangzaosi) &amp; European Flint.</p>
        </div>
        <a href={dataUrl('pedigrees.csv')} download className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-stone-950">Download CSV</a>
      </div>
      {selected && (
        <div className="rounded-2xl border border-amber-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="text-xs font-bold uppercase text-amber-700">Selected Inbred Lineage</div>
          <div className="mt-2 grid gap-3 md:grid-cols-3 text-xs">
            <div className="rounded-xl bg-stone-100 p-3 dark:bg-stone-800">
              <div className="font-semibold text-stone-500">Parents / Origin Population</div>
              <div className="mt-1 font-bold">{selected.female_parent} &times; {selected.male_parent}</div>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 dark:bg-stone-800">
              <div className="font-semibold text-amber-800">{selected.cultivar} ({selected.year})</div>
              <div className="mt-1">{selected.region_institute} &middot; <em>{selected.group_type}</em></div>
              <div className="mt-1 text-stone-600 dark:text-stone-300">{selected.key_traits_genes}</div>
            </div>
            <div className="rounded-xl bg-rose-50 p-3 dark:bg-stone-800">
              <div className="font-semibold text-rose-800">Derived Lines / Hybrids ({descendants.length})</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {descendants.length ? descendants.map((d) => (
                  <button key={d.cultivar} onClick={() => setSelected(d)} className="rounded bg-white px-2 py-0.5 font-semibold text-rose-900 shadow-sm hover:bg-rose-100">{d.cultivar}</button>
                )) : <span className="text-stone-500">Terminal / founder release</span>}
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2 text-xs">
        <select value={grp} onChange={(e) => setGrp(e.target.value)} className="rounded-xl border bg-white px-3 py-2 dark:bg-stone-900">{groups.map((g) => <option key={g} value={g}>{g === 'ALL' ? 'All Heterotic Groups' : g}</option>)}</select>
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search B73, Mo17, CML322, Zheng58, F2, Stiff Stalk, NAM..." className="w-full rounded-xl border bg-white py-2 pl-8 pr-3 dark:bg-stone-900" />
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-white dark:border-stone-800 dark:bg-stone-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-amber-50/70 text-left dark:bg-stone-800"><th className="px-3 py-2">Line / Hybrid</th><th className="px-3 py-2">Female Parent</th><th className="px-3 py-2">Male Parent</th><th className="px-3 py-2">Origin</th><th className="px-3 py-2">Year</th><th className="px-3 py-2">Heterotic Group</th><th className="px-3 py-2">Key Traits / Notes</th></tr></thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {filtered.map((r) => (
              <tr key={r.cultivar} onClick={() => setSelected(r)} className="cursor-pointer hover:bg-amber-50/60 dark:hover:bg-stone-800">
                <td className="px-3 py-2 font-bold text-amber-800">{r.cultivar}</td><td className="px-3 py-2">{r.female_parent}</td><td className="px-3 py-2">{r.male_parent}</td><td className="px-3 py-2">{r.region_institute}</td><td className="px-3 py-2 font-mono">{r.year}</td><td className="px-3 py-2">{r.group_type}</td><td className="px-3 py-2 text-stone-600 dark:text-stone-300">{r.key_traits_genes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function LinkageMapsPage() {
  const [maps, setMaps] = useState<Rec[]>([])
  const [loci, setLoci] = useState<Rec[]>([])
  const [active, setActive] = useState('')
  const [lg, setLg] = useState('')
  useEffect(() => {
    Promise.all([fetchCsv('maps.csv'), fetchCsv('map_loci.csv')]).then(([m, l]) => {
      setMaps(m); setLoci(l); if (m[0]) setActive(m[0].map_id)
    })
  }, [])
  const curLoci = useMemo(() => loci.filter((r) => r.map_id === active), [loci, active])
  const groups = useMemo(() => {
    const m = new Map<string, Rec[]>()
    for (const r of curLoci) { if (!m.has(r.linkage_group)) m.set(r.linkage_group, []); m.get(r.linkage_group)!.push(r) }
    return Array.from(m.entries())
  }, [curLoci])

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="flex items-center gap-2 text-xl font-bold"><GitBranch className="h-5 w-5 text-amber-400" /> Maize Genetic &amp; Linkage Maps ({maps.length} cM maps · {loci.length} loci)</h1>
        <p className="text-xs text-amber-200">Interactive genetic-distance (cM) marker maps extracted from open-access Zea linkage studies.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3 text-xs dark:border-stone-800 dark:bg-stone-900">
        <select value={active} onChange={(e) => { setActive(e.target.value); setLg('') }} className="rounded-lg border px-3 py-1.5 dark:bg-stone-800">
          {maps.map((m) => <option key={m.map_id} value={m.map_id}>{m.name} ({m.n_loci} loci, {m.length_cm} cM)</option>)}
        </select>
        <a href={dataUrl('maps.csv')} download className="ml-auto rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white">Download maps.csv</a>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {groups.map(([g, items]) => {
          const mx = Math.max(...items.map((x) => parseFloat(x.cm) || 0))
          return (
            <button key={g} onClick={() => setLg(g)} className={`rounded-xl border p-3 text-left text-xs transition ${lg === g ? 'border-amber-500 bg-amber-50 dark:bg-stone-800' : 'bg-white hover:border-amber-300 dark:border-stone-800 dark:bg-stone-900'}`}>
              <div className="flex justify-between font-bold"><span>LG {g}</span><span className="font-mono text-amber-700">{mx.toFixed(1)} cM</span></div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                <div className="h-full bg-amber-600" style={{ width: `${Math.min(100, (items.length / 15) * 100)}%` }} />
              </div>
              <div className="mt-1 text-[11px] text-stone-500">{items.length} ordered markers</div>
            </button>
          )
        })}
      </div>
      {lg && (
        <div className="overflow-x-auto rounded-2xl border bg-white dark:border-stone-800 dark:bg-stone-900">
          <table className="w-full text-xs">
            <thead><tr className="border-b bg-amber-50/70 text-left dark:bg-stone-800"><th className="px-3 py-2">LG</th><th className="px-3 py-2">Position (cM)</th><th className="px-3 py-2">Marker / QTL</th><th className="px-3 py-2">Trait</th></tr></thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {curLoci.filter((r) => r.linkage_group === lg).map((r, i) => <tr key={i}><td className="px-3 py-2 font-mono">{r.linkage_group}</td><td className="px-3 py-2 font-mono font-bold text-amber-700">{r.cm}</td><td className="px-3 py-2 font-mono">{r.marker}</td><td className="px-3 py-2">{r.trait}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function MultiTraitPage() {
  const [wins, setWins] = useState<Rec[]>([])
  useEffect(() => { fetchCsv('windows.csv').then((w) => setWins(w.filter((x) => parseInt(x.n_studies || '0', 10) >= 6).sort((a, b) => parseInt(b.n_records, 10) - parseInt(a.n_records, 10)))) }, [])
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-stone-900 via-amber-950 to-rose-950 p-5 text-white">
        <h1 className="text-xl font-bold">Multi-Trait &amp; Pleiotropic QTL Clusters ({wins.length} genomic regions)</h1>
        <p className="text-xs text-amber-200">2 Mb B73 RefGen_v5 windows co-localizing multiple independent studies &amp; traits.</p>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-white dark:border-stone-800 dark:bg-stone-900">
        <table className="w-full text-xs">
          <thead><tr className="border-b bg-amber-50/70 text-left dark:bg-stone-800"><th className="px-3 py-2">Interval (B73 v5)</th><th className="px-3 py-2">Total Loci</th><th className="px-3 py-2">GWAS / QTL</th><th className="px-3 py-2">Studies</th><th className="px-3 py-2">Inspect</th></tr></thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {wins.slice(0, 120).map((w, i) => (
              <tr key={i}><td className="px-3 py-2 font-mono font-bold text-amber-800 dark:text-amber-300">{w.chromosome}:{w.start_mb}–{w.end_mb} Mb</td><td className="px-3 py-2 font-mono">{w.n_records}</td><td className="px-3 py-2 font-mono">{w.n_gwas} / {w.n_qtl}</td><td className="px-3 py-2 font-mono">{w.n_studies}</td><td className="px-3 py-2"><Link to={`/search?q=${w.chromosome}:${w.start_mb}-${w.end_mb}`} className="font-bold text-amber-700 underline">Browse Loci &rarr;</Link></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

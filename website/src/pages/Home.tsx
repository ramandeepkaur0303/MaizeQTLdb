import { FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BarChart3, Check, Copy, Dna, Flame, GitBranch, Map as MapIcon, Search, Sprout } from 'lucide-react'
import { useCSV } from '../lib/useCSV'
import { QTLRecord, MetaQTLRecord } from '../lib/types'
import NewsList from '../components/NewsList'
import { useNews } from '../lib/news'
import { normalizeTrait, TRAIT_COLORS } from '../lib/map'

const BASE = import.meta.env.BASE_URL

// Where to start: worked examples that exist in this database.
const TASKS = [
  { icon: Dna, title: "Bring an old gene name", text: "Paste a GRMZM or Zm00001d name and get the current B73 gene with its annotation.", to: "/expression?genes=GRMZM2G150866", example: "GRMZM2G150866" },
  { icon: Sprout, title: "Flowering time on chromosome 8", text: "The region of ZmRap2.7, where flowering has been mapped many times.", to: "/search?q=8%3A135-136.5%20Mb", example: "8:135-136.5 Mb" },
  { icon: BarChart3, title: "Provitamin A in the kernel", text: "Genes around crtRB1 ranked by expression in kernel tissues.", to: "/expression?region=10%3A138600000-138800000&label=crtRB1%20locus&trait=Grain%20composition%20and%20quality", example: "chromosome 10, 138.6-138.8 Mb" },
  { icon: GitBranch, title: "Which inbreds stand behind yours?", text: "Parents of public and expired-patent inbreds, back to B73, B14, B37 and C103.", to: "/pedigree", example: "inbred pedigrees" },
  { icon: MapIcon, title: "Move between B73 versions", text: "Convert positions among RefGen_v2, v3, v4 and v5.", to: "/convert", example: "v4 to v5" },
  { icon: Flame, title: "Where studies agree", text: "Windows supported by more independent studies than expected.", to: "/hotspots", example: "maize hotspots" },
]

const EXAMPLES = ["Plant height", "Days to silk", "Tassel length", "Zm00001eb000010", "1:34.6-40.2 Mb"]

const CITATION = 'MaizeQTLdb v1.0: a curated database of maize QTL, GWAS associations and meta-QTL on the B73 RefGen_v5 genome, part of PlantQTLome on PGDD 2.0. https://chibba.agtec.uga.edu/ (manuscript in preparation; until it appears, please cite the original studies and MaizeGDB).'

export default function Home() {
  const news = useNews()
  const qtl = useCSV<QTLRecord>('qtl.csv')
  const mqtl = useCSV<MetaQTLRecord>('metaqtl.csv')
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [copied, setCopied] = useState(false)
  const [hs, setHs] = useState<{ n_hotspots: number; by_chromosome: Record<string, number> } | null>(null)
  const [ped, setPed] = useState<{ n_lines: number; n_edges: number; n_founders_labelled: number;
    max_generations: number; top_founders: { founder: string; lines: number }[] } | null>(null)
  const cloned = useCSV<{ id: string }>('cloned_genes.csv')
  const pubs = useCSV<{ id: string; records: string }>('publications.csv')
  useEffect(() => { fetch(`${BASE}data/hotspots_summary.json`).then((r) => r.json()).then(setHs).catch(() => {}) }, [])
  useEffect(() => { fetch(`${BASE}data/pedigree_summary.json`).then((r) => r.json()).then(setPed).catch(() => {}) }, [])

  const stats = useMemo(() => {
    const traits = new Map<string, number>()
    let gwas = 0, placed = 0
    qtl.data.forEach((r) => {
      const t = normalizeTrait(r); traits.set(t, (traits.get(t) ?? 0) + 1)
      if ((r as QTLRecord & { record_type?: string }).record_type === 'GWAS') gwas++
      if (r.chromosome && r.position_interval) placed++
    })
    return {
      qtl: qtl.data.length - gwas, gwas, mqtl: mqtl.data.length, placed,
      studies: new Set([...qtl.data, ...mqtl.data].map((r) => (r.doi || r.reference || '').toLowerCase()).filter(Boolean)).size,
      traits: [...traits.entries()].filter(([t]) => t !== 'Other').sort((a, b) => b[1] - a[1]),
    }
  }, [qtl.data, mqtl.data])

  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search')
  }
  const copyCitation = async () => {
    try { await navigator.clipboard.writeText(CITATION); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch {}
  }
  const n = (v: number) => (qtl.loading ? '…' : v.toLocaleString())

  return (
    <div className="space-y-14">
      {/* SEARCH FIRST */}
      <section className="relative overflow-hidden rounded-2xl px-4 shadow-sm sm:px-6">
        <img src={`${BASE}images/maize-hero.jpg`} alt="A maize field in Bavaria" className="absolute inset-0 h-full w-full object-cover object-bottom" />
        <div className="absolute inset-0 bg-gradient-to-b from-wheat-900/75 via-wheat-800/60 to-wheat-900/80" />
        <a href="https://commons.wikimedia.org/wiki/File:Maize_field_in_Bavaria_in_Summer_2013.JPG" target="_blank" rel="noreferrer"
          className="absolute bottom-2 right-3 z-10 text-[11px] text-white/70 hover:text-white">Photo: High Contrast, Wikimedia Commons (CC BY 3.0 de)</a>
        <div className="relative mx-auto max-w-4xl py-14 text-center sm:py-20 2xl:py-24">
          <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow sm:text-5xl xl:text-6xl">
            Ear, tassel and flowering: <span className="text-green-300">the maize loci on B73</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-white/90">
            Association panels and biparental crosses have produced {n(stats.qtl + stats.gwas)} records for maize. Those with a known genome position are placed on B73 RefGen_v5, and older gene names such as GRMZM and Zm00001d open the current gene.
          </p>
          <form onSubmit={onSearch} className="mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-xl border-2 border-wheat-200 bg-white p-2 shadow-lg shadow-wheat-900/5 transition focus-within:border-green-500">
            <Search className="ml-2 h-5 w-5 flex-shrink-0 text-wheat-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus
              placeholder="Days to silk, tb1, GRMZM2G150866…"
              className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-base outline-none placeholder:text-wheat-400" aria-label="Search MaizeQTLdb" />
            <button type="submit" className="btn-primary px-5 py-2.5 text-base">Search</button>
          </form>
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
            <span className="py-1 text-white/80">Try:</span>
            {EXAMPLES.map((t) => (
              <button key={t} onClick={() => navigate(`/search?q=${encodeURIComponent(t)}`)}
                className="rounded-full border border-white/30 bg-white/15 px-3 py-1 font-medium text-white backdrop-blur transition hover:bg-white hover:text-green-800">{t}</button>
            ))}
          </div>
        </div>
      </section>

      {/* COUNTS */}
      <section aria-label="Database counts" className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-4">
        {([
          ['QTL', stats.qtl, '/search?type=QTL'],
          ['GWAS associations', stats.gwas, '/search?type=GWAS'],
          ['Meta-QTL', stats.mqtl, '/data/metaqtl'],
          ['QTL hotspots', hs?.n_hotspots ?? 0, '/hotspots'],
          ['Cloned genes', cloned.data.length, '/data/cloned-genes'],
          ['Publications with records', pubs.data.filter((r) => +r.records > 0).length, '/publications'],
          ['Pedigree lines', ped?.n_lines ?? 0, '/pedigree'],
        ] as [string, number, string][]).filter(([, v]) => qtl.loading || v > 0).map(([label, v, to]) => (
          <Link key={label} to={to} className="card card-hover p-4 text-center">
            <div className="text-3xl font-extrabold tabular-nums text-wheat-900">{n(v)}</div>
            <div className="mt-0.5 text-sm text-wheat-500">{label}</div>
          </Link>
        ))}
      </section>

      {/* TRAITS */}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold text-wheat-900">What maize studies measured</h2>
          <Link to="/statistics" className="text-sm font-semibold text-green-700 hover:underline">All statistics</Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {stats.traits.map(([name, count]) => (
            <Link key={name} to={`/search?trait=${encodeURIComponent(name)}`}
              className="flex items-center gap-3 rounded-xl border border-wheat-200 bg-white px-4 py-3 transition hover:border-green-400 hover:bg-green-50/40">
              <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: TRAIT_COLORS[name as keyof typeof TRAIT_COLORS] ?? '#888' }} />
              <span className="flex-1 font-medium text-wheat-800">{name}</span>
              <span className="text-sm tabular-nums text-wheat-500">{count.toLocaleString()}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* TASKS */}
      <section>
        <h2 className="text-2xl font-bold text-wheat-900">Pick a place to start in maize</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[2400px]:grid-cols-6">
          {TASKS.map(({ icon: Icon, title, text, to, example }) => (
            <Link key={title} to={to} className="card card-hover group flex gap-4">
              <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-green-50 text-green-600"><Icon className="h-5 w-5" /></span>
              <div>
                <h3 className="font-bold text-wheat-900 group-hover:text-green-700">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-wheat-600">{text}</p>
                <p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-green-700">{example} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* WHAT IS IN HERE */}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold text-wheat-900">What has been collected for maize</h2>
          <Link to="/downloads" className="text-sm font-semibold text-green-700 hover:underline">Every table as CSV</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {([
            ['Mapped loci', `${n(stats.qtl + stats.gwas)} QTL and GWAS associations from ${n(pubs.data.filter((r) => +r.records > 0).length)} publications, each with its trait as published, population, method, and interval on B73 RefGen_v5`, '/data/qtl'],
            ['Meta-QTL', `${n(stats.mqtl)} loci agreed on by several independent studies, fitted from the records themselves, with the genes inside each one`, '/data/metaqtl'],
            ['Hotspots', `${hs ? n(hs.n_hotspots) : '—'} regions carrying more independent studies than chance allows, tested by permutation`, '/hotspots'],
            ['Pedigree', ped && ped.n_lines > 0
              ? `${n(ped.n_lines)} cultivars and breeding lines, ${n(ped.n_edges)} parent links, up to ${ped.max_generations} generations deep, with ${n(ped.n_founders_labelled)} lines whose own parents are unrecorded`
              : 'Who every cultivar descends from, and how related two lines are', '/pedigree'],
          ] as [string, string, string][]).map(([title, text, to]) => (
            <Link key={title} to={to} className="card card-hover">
              <h3 className="font-bold text-wheat-900">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-wheat-600">{text}</p>
            </Link>
          ))}
        </div>
        {ped && ped.top_founders?.length > 1 && (
          <p className="mt-4 text-sm text-wheat-600">
            {ped.top_founders[0].founder} and {ped.top_founders[1].founder} recur most often, behind {n(ped.top_founders[0].lines)} and {n(ped.top_founders[1].lines)} lines.{' '}
            <Link className="font-semibold text-green-700 hover:underline" to="/pedigree">Open the maize pedigrees</Link>
          </p>
        )}
      </section>

      {/* PGDD */}
      <section className="flex flex-col items-start gap-5 rounded-2xl border border-green-200 bg-green-50 p-6 sm:flex-row sm:items-center">
        <img src={`${BASE}images/logos/pgdd.png`} alt="PGDD 2.0" className="h-14 w-auto rounded-lg bg-white p-2" loading="lazy" />
        <div className="flex-1">
          <h2 className="text-lg font-bold text-wheat-900">Two copies, unequally kept</h2>
          <p className="mt-1 text-sm leading-relaxed text-wheat-700">
            The maize lineage doubled its genome after separating from sorghum, and many genes have since lost one copy. Gene cards show the sorghum match, which helps tell retained pairs from single survivors.
          </p>
        </div>
        <a className="btn" href="https://chibba.agtec.uga.edu/" target="_blank" rel="noreferrer">Visit PGDD 2.0</a>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {news.items.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-wheat-900">News</h2>
            <div className="card mt-4 px-5 py-1"><NewsList items={news.items.slice(0, 3)} /></div>
          </section>
        )}
        <section>
          <h2 className="text-xl font-bold text-wheat-900">How to cite</h2>
          <div className="card mt-4">
            <p className="text-sm leading-relaxed text-wheat-700">{CITATION}</p>
            <button className="btn-primary mt-4" onClick={copyCitation}>
              {copied ? <><Check className="h-4 w-4" /> Copied</> : <><Copy className="h-4 w-4" /> Copy citation</>}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

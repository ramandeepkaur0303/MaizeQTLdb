import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, Check, Copy, Dna, Flame, GitBranch, Map as MapIcon, Search, Sprout } from 'lucide-react'
import { dataUrl } from '../lib/dataUrl'
import NewsList from '../components/NewsList'
import { useNews } from '../lib/news'

import MaizePlant from '../components/MaizePlant'
import ChromosomeFigure from '../components/ChromosomeFigure'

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

const CITATION = 'MaizeQTLdb v1.0: a curated database of maize QTL, GWAS associations and meta-QTL on the B73 RefGen_v5 genome, part of the PlantQTLdb consortium. https://chibba.agtec.uga.edu/PlantQTLdb (manuscript in preparation; until it appears, please cite the original studies and MaizeGDB).'

type Stats = { qtl: number; gwas: number; mqtl: number; placed: number; studies: number; traits: [string, number][]; cloned: number; pubs: number }
const EMPTY: Stats = { qtl: 0, gwas: 0, mqtl: 0, placed: 0, studies: 0, traits: [], cloned: 0, pubs: 0 }

export default function Home() {
  const news = useNews()
  const [loaded, setStats] = useState<Stats | null>(null)
  const stats = loaded ?? EMPTY
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [copied, setCopied] = useState(false)
  const [hs, setHs] = useState<{ n_hotspots: number; by_chromosome: Record<string, number> } | null>(null)
  const [ped, setPed] = useState<{ n_lines: number; n_edges: number; n_founders_labelled: number;
    max_generations: number; top_founders: { founder: string; lines: number }[] } | null>(null)
  useEffect(() => { fetch(dataUrl('home_stats.json')).then((r) => r.json()).then(setStats).catch(() => {}) }, [])
  useEffect(() => { fetch(`${BASE}data/hotspots_summary.json`).then((r) => r.json()).then(setHs).catch(() => {}) }, [])
  useEffect(() => { fetch(`${BASE}data/pedigree_summary.json`).then((r) => r.json()).then(setPed).catch(() => {}) }, [])

  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search')
  }
  const copyCitation = async () => {
    try { await navigator.clipboard.writeText(CITATION); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch {}
  }
  const n = (v: number) => (!loaded ? '…' : v.toLocaleString())

  const sceneCounts = Object.fromEntries(stats.traits)
  const below = (<><dl className="grid grid-cols-2 gap-x-6 gap-y-4 xl:grid-cols-[repeat(4,auto)]">
        {([['QTL', stats.qtl, '/search?type=QTL'], ['GWAS loci', stats.gwas, '/search?type=GWAS'], ['Meta-QTL', stats.mqtl, '/data/metaqtl'], ['Cloned genes', stats.cloned, '/data/cloned-genes']] as [string, number | undefined, string][]).map(([l, v, to]) => (
          <Link key={l} to={to} className="group"><dd className="font-serif text-3xl font-bold tabular-nums">{n(v as number)}</dd><dt className="text-[15px] opacity-85 group-hover:underline">{l}</dt></Link>
        ))}
      </dl>
      <p className="flex flex-wrap items-center gap-x-4 text-[15px]"><span className="opacity-80">Try</span>
        {EXAMPLES.map((t) => <button key={t} onClick={() => navigate(`/search?q=${encodeURIComponent(t)}`)} className="py-1.5 underline decoration-current/40 underline-offset-4 hover:decoration-current">{t}</button>)}
      </p></>)

  return (
    <div className="-mx-4 -mt-6 sm:-mx-6 lg:-mx-10 lg:-mt-8 2xl:-mx-14">
      <section className="crop-hero">
        <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[minmax(0,1fr)_minmax(0,800px)]">
          <div className="bg-[#ffd34d] px-5 pb-8 pt-10 sm:px-8 lg:bg-transparent lg:px-12 lg:py-0 " >
            <div className="flex flex-col justify-center lg:h-[670px]">
              <h1 className="font-serif text-4xl font-bold leading-[1.06] text-wheat-900 sm:text-5xl xl:text-[3.7rem]">Maize, tassel to brace root</h1>
              <p className="mt-4 max-w-xl text-lg text-wheat-800">{`${n(stats.qtl + stats.gwas)} published loci on B73, sorted by where on the plant they act. Pick a part, or search.`}</p>
              <form onSubmit={onSearch} className="mt-6 flex max-w-xl overflow-hidden rounded-md bg-white shadow-[0_2px_0_rgba(0,0,0,.25)]">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Trait, gene, marker or region" aria-label="Search MaizeQTLdb" className="h-14 min-w-0 flex-1 bg-transparent px-4 text-lg text-wheat-900 outline-none" />
                <button type="submit" className="flex w-16 items-center justify-center bg-[#2b1c08] text-white" aria-label="Search"><Search className="h-6 w-6" /></button>
              </form>
            </div>
            <div className="hidden flex-col justify-center gap-4 text-white lg:flex lg:h-[210px]">{below}</div>
          </div>
          <MaizePlant counts={sceneCounts} />
          <div className="space-y-6 bg-[#2b1c08] px-5 pb-10 pt-4 text-white sm:px-8 lg:hidden">{below}</div>
        </div>
      </section>
      <div className="mx-auto max-w-[1600px] space-y-16 px-5 py-14 sm:px-8 lg:px-12">
      <section>
        <h2 className="font-serif text-3xl font-bold text-wheat-900">Ten rows of kernels</h2>
        <p className="mb-6 mt-2 max-w-3xl text-lg text-wheat-600">Each row is a chromosome and each kernel four megabases. The darker the kernel, the more independent studies mapped a trait there. Select one to open its loci.</p>
        <ChromosomeFigure kind="ear" />
      </section>
      <section>
        <h2 className="font-serif text-3xl font-bold text-wheat-900">Start with a question</h2>
        <div className="mt-6 grid gap-x-12 gap-y-9 md:grid-cols-2 xl:grid-cols-3">
          {TASKS.map(({ title, text, to, example }) => (
            <div key={title} className="border-t-[3px] border-wheat-900 pt-3"><h3 className="font-serif text-xl font-bold text-wheat-900">{title}</h3><p className="mt-1 text-wheat-700">{text}</p><Link to={to} className="mt-2 inline-block py-1 font-semibold text-green-700 underline underline-offset-4 hover:text-green-900">{example}</Link></div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-serif text-3xl font-bold text-wheat-900">All trait groups</h2>
        <ul className="mt-4 columns-1 gap-12 sm:columns-2 xl:columns-3">
          {stats.traits.map(([name, count]) => (
            <li key={name} className="break-inside-avoid border-b border-wheat-200"><Link to={`/search?trait=${encodeURIComponent(name)}`} className="flex justify-between gap-4 py-2 hover:underline"><span>{name}</span><span className="tabular-nums text-wheat-600">{count.toLocaleString()}</span></Link></li>
          ))}
        </ul>
      </section>

      {/* WHAT IS IN HERE */}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold text-wheat-900">What has been collected for maize</h2>
          <Link to="/downloads" className="text-sm font-semibold text-green-700 hover:underline">Every table as CSV</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {([
            ['Mapped loci', `${n(stats.qtl + stats.gwas)} QTL and GWAS associations from ${n(stats.pubs)} publications, each with its trait as published, population, method, and interval on B73 RefGen_v5`, '/data/qtl'],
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
    </div>
  )
}

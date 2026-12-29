import { FormEvent, ReactNode, useEffect, useState } from 'react'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { GitBranch,
  BarChart3, BookOpen, Boxes, Download, Dna, FileText, Flame, GitMerge, HelpCircle, Home, Info, Layers,
  Map as MapIcon, Menu, Newspaper, Repeat, Search, Sprout, Table2, Users, X, Mail, Link2, Quote, Network, Shuffle, Activity,
} from 'lucide-react'
import { ExprDialogHost } from './ExprProfile'
import { LocusDialogHost } from './LocusCard'
import { AssemblySelect } from '../lib/assemblyView'
import Consortium from './Consortium'

const BASE = import.meta.env.BASE_URL

type Item = { to: string; label: string; icon: typeof Home }
// Every feature listed in the sidebar, grouped by what people want to do; nothing hidden in drop-downs.
const NAV: { title: string; items: Item[] }[] = [
  { title: '', items: [{ to: '/', label: 'Home', icon: Home }, { to: '/search', label: 'Search', icon: Search }] },
  { title: 'Explore the genome', items: [
    { to: '/map', label: 'Genome map', icon: MapIcon },
    { to: '/hotspots', label: 'QTL hotspots', icon: Flame },
    { to: '/manhattan', label: 'Manhattan plot', icon: Activity },
    { to: '/pangenome', label: 'Pangenome', icon: Boxes },
    { to: '/pedigree', label: 'Pedigree', icon: GitBranch },
    { to: '/data/multi-trait', label: 'Multi-trait loci', icon: GitMerge },
  ] },
  { title: 'Data tables', items: [
    { to: '/data/qtl', label: 'QTL & GWAS', icon: Table2 },
    { to: '/data/metaqtl', label: 'Meta-QTL', icon: Layers },
    { to: '/data/cloned-genes', label: 'Cloned genes', icon: Dna },
    { to: '/data/candidate-genes', label: 'Candidate genes', icon: Sprout },
    { to: '/data/eqtl', label: 'Expression QTL', icon: Activity },
    { to: '/data/linkage-maps', label: 'Genetic maps', icon: Network },
    { to: '/publications', label: 'Publications', icon: FileText },
  ] },
  { title: 'Tools', items: [
    { to: '/statistics', label: 'Statistics', icon: BarChart3 },
    { to: '/downloads', label: 'Downloads', icon: Download },
    { to: '/convert', label: 'Assembly conversion', icon: Repeat },
  ] },
  { title: 'Help & about', items: [
    { to: '/tutorial', label: 'Tutorial', icon: BookOpen },
    { to: '/faq', label: 'FAQ & methods', icon: HelpCircle },
    { to: '/about', label: 'About', icon: Info },
    { to: '/news', label: 'News', icon: Newspaper },
    { to: '/links', label: 'Related resources', icon: Link2 },
    { to: '/credits', label: 'How to cite', icon: Quote },
    { to: '/team', label: 'Team', icon: Users },
    { to: '/contact', label: 'Contact', icon: Mail },
  ] },
]

function SideSearch({ onDone }: { onDone?: () => void }) {
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const go = (e: FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search')
    setQ(''); onDone?.()
  }
  return (
    <form onSubmit={go} className="flex items-center gap-2 rounded-lg border border-wheat-300 bg-white px-2.5 py-1.5 focus-within:border-green-500">
      <Search className="h-4 w-4 flex-shrink-0 text-wheat-400" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Trait, gene, marker…" aria-label="Search MaizeQTLdb"
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-wheat-400" />
    </form>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex h-full flex-col gap-4 overflow-y-auto px-3 py-4" aria-label="Main">
      <SideSearch onDone={onNavigate} />
      {NAV.map((g, i) => (
        <div key={i}>
          {g.title && <div className="mb-1 px-3 text-xs font-bold uppercase tracking-wider text-wheat-400">{g.title}</div>}
          <ul className="space-y-0.5">
            {g.items.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink to={to} end={to === '/'} onClick={onNavigate}
                  className={({ isActive }) => `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[15px] font-medium transition ${
                    isActive ? 'bg-green-600 text-white shadow-sm' : 'text-wheat-700 hover:bg-wheat-100 hover:text-wheat-900'}`}>
                  <Icon className="h-[18px] w-[18px] flex-shrink-0" />{label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <a href="https://chibba.agtec.uga.edu/PlantQTLdb" target="_blank" rel="noopener"
        className="mt-auto flex items-center gap-2 rounded-lg border border-wheat-200 bg-white p-2.5 text-xs text-wheat-600 hover:border-green-400">
        <img src={`${BASE}images/logos/plantqtldb-mark.png`} alt="" className="h-6 w-auto" loading="lazy" />
        <span>Member of the <b className="text-wheat-800">PlantQTLdb</b> consortium</span>
      </a>
    </nav>
  )
}


/** The sidebar's groups laid out along the bar: the group opens on click, like a menu. */
function TopNav() {
  const [menu, setMenu] = useState<string | null>(null)
  const { pathname } = useLocation()
  return (
    <>
      {(NAV.find((g) => !g.title)?.items ?? []).map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.to === '/'}
          className={({ isActive }) => `rounded-card px-3 py-2 text-sm font-semibold transition ${
            isActive ? 'bg-green-50 text-green-800' : 'text-wheat-700 hover:bg-wheat-100'}`}
        >
          {n.label}
        </NavLink>
      ))}
      {NAV.filter((g) => g.title).map((g) => {
        const active = g.items.some((n) => pathname === n.to)
        return (
          <div key={g.title} className="relative" onMouseLeave={() => setMenu(null)}>
            <button
              type="button"
              onClick={() => setMenu(menu === g.title ? null : g.title)}
              className={`inline-flex items-center gap-1 rounded-card px-3 py-2 text-sm font-semibold transition ${
                active ? 'bg-green-50 text-green-800' : 'text-wheat-700 hover:bg-wheat-100'}`}
              aria-haspopup="menu"
              aria-expanded={menu === g.title}
            >
              {g.title} <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {menu === g.title && (
              <div className="absolute left-0 top-full z-40 w-60 rounded-card border border-wheat-200 bg-white py-1 shadow-lg" role="menu">
                {g.items.map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    onClick={() => setMenu(null)}
                    className={({ isActive }) => `block px-3 py-1.5 text-sm ${
                      isActive ? 'font-semibold text-green-800' : 'text-wheat-700'} hover:bg-wheat-50`}
                  >
                    {n.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const path = useLocation().pathname
  useEffect(() => { window.scrollTo(0, 0); setOpen(false) }, [path])

  return (
    <div className="min-h-screen">

      <header className="sticky top-0 z-30 border-b border-wheat-200 bg-white">
        <div className="mx-auto flex h-16 max-w-[1800px] items-center gap-3 px-4 lg:px-8">
          <button className="rounded-card p-1.5 text-wheat-700 hover:bg-wheat-100 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link to="/" className="flex items-center gap-2.5" aria-label="MaizeQTLdb home">
            <img src={`${BASE}images/logos/maizeqtldb-logo.png`} alt="MaizeQTLdb" className="h-9 w-auto object-contain sm:h-12" />
          </Link>
          <nav className="ml-6 hidden min-w-0 flex-1 items-center gap-0.5 lg:flex">
            <TopNav />
          </nav>
          <AssemblySelect className="ml-auto" />
        </div>
      </header>

      <div className="flex">
        {open && (
          <div className="fixed inset-0 top-16 z-20 lg:hidden">
            <div className="absolute inset-0 bg-wheat-900/30" onClick={() => setOpen(false)} />
            <aside className="relative h-full w-64 overflow-y-auto border-r border-wheat-200 bg-wheat-50 shadow-xl"><Sidebar onNavigate={() => setOpen(false)} /></aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="mx-auto w-full max-w-[1800px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
          <Consortium />
          <footer className="bg-wheat-900 px-4 py-10 text-sm text-wheat-200 sm:px-6 lg:px-10">
            <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-lg font-extrabold text-white">MaizeQTLdb</p>
                <p className="mt-2 max-w-xs">Please cite the original studies along with this database.</p>
              </div>
              {([
                ['Explore', [['/search', 'Search'], ['/map', 'Genome map'], ['/hotspots', 'QTL hotspots'], ['/expression', 'Genes and expression']]],
                ['Data', [['/data/qtl', 'QTL and GWAS'], ['/data/metaqtl', 'Meta-QTL'], ['/publications', 'Publications'], ['/downloads', 'Downloads']]],
                ['Help', [['/tutorial', 'Tutorial'], ['/faq', 'Methods'], ['/credits', 'How to cite'], ['/contact', 'Contact']]],
              ] as [string, [string, string][]][]).map(([t, l]) => (
                <div key={t}>
                  <p className="font-bold text-white">{t}</p>
                  <ul className="mt-2">{l.map(([to, label]) => <li key={to}><Link to={to} className="inline-block py-1 underline-offset-4 hover:text-white hover:underline">{label}</Link></li>)}</ul>
                </div>
              ))}
            </div>
            <p className="mx-auto mt-8 max-w-7xl text-wheat-300">© {new Date().getFullYear()} Ankush Sharma</p>
          </footer>
        </div>
      </div>
      <ExprDialogHost />
      <LocusDialogHost />
    </div>
  )
}

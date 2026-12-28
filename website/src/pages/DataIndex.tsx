import { Link } from 'react-router-dom'
import { Database, GitBranch, Network, Dna, Map as MapIcon, Layers, BookOpen, BarChart3, ArrowRightLeft, Flame } from 'lucide-react'
import PageHero from '../components/PageHero'

const items = [
  { to: '/data/qtl', icon: Database, title: 'QTL', desc: 'QTL and GWAS records from interval mapping and GWAS.' },
  { to: '/data/multi-trait', icon: Layers, title: 'Multi-trait QTL', desc: 'Pleiotropic loci reported against 2+ co-mapped traits: curated files and loci co-mapped within studies for all traits.' },
  { to: '/data/metaqtl', icon: GitBranch, title: 'MetaQTL', desc: 'Consensus QTL regions across studies.' },
  { to: '/hotspots', icon: Flame, title: 'QTL hotspots', desc: '1-Mb windows where more independent studies map QTL than chance would give, with the genes inside.' },
  { to: '/data/candidate-genes', icon: Dna, title: 'Candidate Genes', desc: 'Genes underlying QTL regions.' },
  { to: '/data/eqtl', icon: Dna, title: 'Expression QTL', desc: 'Loci that control gene expression, with the meta-QTL that contain each gene.' },
  { to: '/expression', icon: BarChart3, title: 'Gene expression', desc: 'Expression of maize genes in 29 tissues from root and nodule to kernel, by gene or for the genes in a QTL interval.' },
  { to: '/convert', icon: ArrowRightLeft, title: 'Assembly conversion', desc: 'Convert positions and QTL intervals from B73 RefGen_v5 or ZH13 v2 to B73 RefGen_v5 using whole-chromosome alignment blocks.' },
  { to: '/map', icon: MapIcon, title: 'Genome Map', desc: 'Ideogram, circos and linkage (cM) views of QTLs and MetaQTLs.' },
  { to: '/data/linkage-maps', icon: GitBranch, title: 'Linkage maps', desc: 'Marker-order genetic maps from the published literature.' },
  { to: '/publications', icon: BookOpen, title: 'Publications', desc: 'Every source study, with the records it contributed.' },
  { to: '/downloads', icon: Database, title: 'Downloads', desc: 'Every table as a CSV file, with row counts and sizes.' },
]

export default function DataIndex() {
  return (
    <div>
      <PageHero
        eyebrow="Data tables"
        title="Browse the database"
        subtitle="Curated tables of QTL, GWAS associations, meta-QTL and candidate genes, all sortable, searchable and exportable as CSV."
        variant="side"
      />
      <div className="grid gap-4 md:grid-cols-2">
        {items.map(({ to, icon: Icon, title, desc }) => (
          <Link key={to} to={to} className="card block transition hover:border-wheat-400">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-wheat-100 p-2 text-wheat-700">
                <Icon className="h-5 w-5" />
              </div>
              <div className="text-lg font-semibold">{title}</div>
            </div>
            <p className="mt-2 text-sm text-wheat-700">{desc}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}

import { ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'

interface Resource {
  name: string
  url: string
  desc: string
  logo: string
  category: 'Database' | 'Browser' | 'Programme' | 'Portal'
}

const BASE = import.meta.env.BASE_URL
const resources: Resource[] = [
  {
    name: 'PGDD 2.0',
    url: 'https://chibba.agtec.uga.edu/',
    desc: 'Plant Genome Duplication Database: synteny, whole-genome duplications and gene duplication types for 2,300+ plant genomes, including maize B73 RefGen_v5 (Glyma), about 70 other maize genomes, wild maize and other legumes. Gene cards here load its collinear blocks; PlantQTLome is hosted there.',
    logo: `${BASE}images/logos/pgdd.png`,
    category: 'Database'
  },
  {
    name: 'MaizeGDB',
    url: 'https://www.soybase.org/',
    desc: 'USDA-ARS maize genetics and genomics database: QTL and GWAS collections, genetic maps, markers, gene symbols, expression and genome browsers. The main source of the QTL here.',
    logo: '',
    category: 'Database'
  },
  {
    name: 'SSBP (NJAU)',
    url: 'https://biotec2.njau.edu.cn/ssbp/',
    desc: 'Maize smart breeding platform with a meta-GWAS-based, pleiotropy-aware QTL atlas of the USDA maize collection (Liu et al. 2026, Molecular Plant). Its lead SNPs and QTL regions are included here, converted to B73 RefGen_v5.',
    logo: '',
    category: 'Database'
  },
  {
    name: 'LegumeInfo / LIS datastore',
    url: 'https://data.legumeinfo.org/Glycine/max/',
    desc: 'Open datastore of the Legume Information System and MaizeGDB: genomes, annotations, markers, QTL, GWAS, maps and expression for Zea mays, the files this database is built from.',
    logo: '',
    category: 'Portal'
  },
  {
    name: 'MaizeGDB genome browser',
    url: 'https://jbrowse.maizegdb.org/',
    desc: 'JGI plant genomics portal: B73 RefGen_v5 a4 genome, gene reports and JBrowse. Gene and position links here open in it.',
    logo: '',
    category: 'Browser'
  },
  {
    name: 'SoyKB',
    url: 'https://soykb.org/',
    desc: 'Maize Knowledge Base: integrated maize genomics, germplasm resequencing and breeding tools.',
    logo: '',
    category: 'Database'
  },
  {
    name: 'WheatQTLdb v3.0',
    url: 'https://wheatqtldbv3.org/',
    desc: 'The wheat database this site is built from: the same QTL-to-gene-to-synteny workflow for bread wheat and its relatives.',
    logo: '',
    category: 'Database'
  },
]

const categoryColors: Record<Resource['category'], string> = {
  Database: 'bg-emerald-100 text-emerald-800',
  Browser: 'bg-blue-100 text-blue-800',
  Programme: 'bg-amber-100 text-amber-800',
  Portal: 'bg-purple-100 text-purple-800',
}

function ResourceCard({ resource }: { resource: Resource }) {
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noreferrer"
      className="group relative flex flex-col overflow-hidden rounded-xl border border-wheat-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md hover:border-wheat-400"
    >
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-20 items-center justify-center overflow-hidden rounded-lg bg-wheat-50 p-2">
            {resource.logo && <img
              src={resource.logo}
              alt={`${resource.name} logo`}
              className="h-full w-full object-contain"
              onError={(e) => {
                const target = e.currentTarget
                target.style.display = 'none'
                target.nextElementSibling?.classList.remove('hidden')
              }}
            />}
            <div className={`${resource.logo ? 'hidden' : ''} flex h-full w-full items-center justify-center`}>
              <span className="text-lg font-bold text-wheat-600">{resource.name.slice(0, 2)}</span>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-wheat-900 group-hover:text-wheat-700">
              {resource.name}
            </h3>
            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${categoryColors[resource.category]}`}>
              {resource.category}
            </span>
          </div>
        </div>
        <ExternalLink className="h-4 w-4 text-wheat-400 transition-colors group-hover:text-wheat-600" />
      </div>
      <p className="text-sm leading-relaxed text-wheat-700">
        {resource.desc}
      </p>
    </a>
  )
}

export default function UsefulLinks() {
  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Resources"
        title="Useful Links"
        subtitle="Maize and legume genomics databases, genome browsers and the companion resources of PlantQTLome."
        variant="side"
      />

      <section>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-wheat-900">Partner Resources</h2>
          <span className="text-sm text-wheat-600">{resources.length} resources</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((r) => (
            <ResourceCard key={r.url} resource={r} />
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-wheat-200 bg-white p-6">
        <h3 className="mb-3 font-semibold text-wheat-900">Suggest a Resource</h3>
        <p className="text-sm text-wheat-700">
          Know a maize genomics resource we should list?{' '}
          <Link to="/contact" className="font-medium underline hover:text-wheat-900">
            Contact us
          </Link>{' '}
          with the URL and a brief description.
        </p>
      </section>
    </div>
  )
}

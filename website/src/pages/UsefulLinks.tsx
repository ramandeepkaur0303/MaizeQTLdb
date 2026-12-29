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
    desc: 'Plant Genome Duplication Database: gene duplication, collinear blocks and pangenomes across plants. Every maize gene here links to its PGDD locus page, and PlantQTLdb is hosted there.',
    logo: `${BASE}images/logos/pgdd.png`,
    category: 'Database'
  },
  {
    name: 'MaizeGDB',
    url: 'https://www.maizegdb.org/',
    desc: 'Maize Genetics and Genomics Database (USDA-ARS): gene pages, genome browsers, genetic maps, stocks and curated literature. Every maize gene here links to its MaizeGDB page.',
    logo: '',
    category: 'Database'
  },
  {
    name: 'MaizeMine',
    url: 'https://maizemine.rnet.missouri.edu/maizemine/',
    desc: 'Query tool over MaizeGDB data. The nested association mapping GWAS set used here was exported from it.',
    logo: '',
    category: 'Database'
  },
  {
    name: 'Ensembl Plants: maize',
    url: 'https://plants.ensembl.org/Zea_mays/Info/Index',
    desc: 'Genome browser, gene trees, variation and assembly conversion files for B73.',
    logo: '',
    category: 'Browser'
  },
  {
    name: 'Gramene',
    url: 'https://www.gramene.org/',
    desc: 'Comparative genomics for grasses, and the source of the archived Gramene QTL records.',
    logo: '',
    category: 'Portal'
  },
  {
    name: 'GWAS Atlas',
    url: 'https://ngdc.cncb.ac.cn/gwas/',
    desc: 'Curated genome-wide association results from published studies (National Genomics Data Center, China).',
    logo: '',
    category: 'Database'
  },
  {
    name: 'WheatQTLdb v3.0',
    url: 'https://wheatqtldbv3.org/',
    desc: 'The sister database for wheat.',
    logo: '',
    category: 'Database'
  },
  {
    name: 'SoybeanQTLdb',
    url: 'https://soybeanqtldb.org/',
    desc: 'The sister database for soybean.',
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
        subtitle="Maize databases, genome browsers and the companion resources of the PlantQTLdb consortium."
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

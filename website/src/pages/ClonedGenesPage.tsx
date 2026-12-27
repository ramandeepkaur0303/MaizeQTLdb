import { ColumnDef } from '@tanstack/react-table'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import PageHero from '../components/PageHero'
import DataTable from '../components/DataTable'
import AsyncBoundary from '../components/AsyncBoundary'
import PgddGeneBadge from '../components/PgddGeneBadge'
import { useCSV } from '../lib/useCSV'
import { SPECIES } from '../lib/species'
import { Position } from '../lib/assemblyView'

export interface ClonedGene {
  id: string; symbol: string; name: string; gene: string; chromosome: string; position: string; traits: string
  synopsis: string; evidence: string; confidence: string; references: string; n_records: string; records: string
  record_traits: string; source: string
}

const CONF: Record<string, string> = {
  '5': 'Confirmed by mutant or transgenic analysis of the gene itself',
  '4': 'Strong evidence (e.g. fine mapping plus a causal variant, or transgenic test of an ortholog)',
  '3': 'Moderate evidence (association plus expression or orthology)',
  '2': 'Suggestive evidence',
  '1': 'Weak evidence',
}

function refs(s: string | undefined) {
  // a source that lists no reference for a gene leaves this column empty
  return (s ?? '').split('; ').filter(Boolean).map((r, i) => {
    const m = r.match(/^(.*) doi:(\S+)$/)
    return m ? <a key={i} className="mr-2 underline" href={`https://doi.org/${m[2]}`} target="_blank" rel="noreferrer">{m[1] || m[2]}</a> : <span key={i}>{r}</span>
  })
}

const posOf = (r: ClonedGene): string => {
  const g = r as ClonedGene & { start_bp?: string; end_bp?: string }
  const p = String(g.position ?? '').trim()
  if (p) return p
  const a = String(g.start_bp ?? '').trim()
  const b = String(g.end_bp ?? '').trim()
  return a && b ? `${a}-${b}` : a || ''
}

const columns: ColumnDef<ClonedGene, any>[] = [
  { accessorKey: 'symbol', header: 'Gene', cell: ({ row }) => <span className="font-semibold">{row.original.symbol}</span> },
  { accessorKey: 'name', header: 'Name' },
  {
    accessorKey: 'gene', header: 'Gene model',
    cell: ({ row }) => {
      const g = row.original.gene
      const ok = SPECIES.geneId.test(g)
      return (
        <span className="inline-flex items-center gap-1.5">
          {ok ? <Link className="underline" to={`/expression?genes=${encodeURIComponent(g)}`}>{g}</Link> : <span>{g}</span>}
          {ok && <PgddGeneBadge id={g} />}
          {ok && <a href={SPECIES.links.gene(g)} target="_blank" rel="noreferrer" className="text-wheat-500 hover:text-wheat-800"><ExternalLink className="h-3 w-3" /></a>}
        </span>
      )
    },
  },
  {
    // Some sources give the gene one `position` interval, others a start and an end in their own
    // columns. Either is read here, and a gene with neither is shown as not placed rather than
    // crashing the table.
    id: 'loc', header: 'Position', accessorFn: (r) => `${r.chromosome}:${posOf(r)}`,
    cell: ({ row }) => row.original.chromosome && posOf(row.original)
      ? <Link className="underline" to={`/search?q=${encodeURIComponent(`${row.original.chromosome}:${posOf(row.original)}`)}`}>
          {row.original.chromosome}:<Position chromosome={row.original.chromosome} interval={posOf(row.original)}
            fallback={Number(posOf(row.original).split('-')[0]).toLocaleString()} />
        </Link>
      : <span className="text-wheat-500">not on {SPECIES.assembly.short}</span>,
  },
  { accessorKey: 'traits', header: 'Trait' },
  { accessorKey: 'synopsis', header: 'What it does', cell: ({ row }) => <span className="text-sm" title={row.original.evidence}>{row.original.synopsis}</span> },
  { accessorKey: 'confidence', header: 'Evidence', cell: ({ row }) => <span title={CONF[row.original.confidence] ?? ''} className="badge">{row.original.confidence}/5</span> },
  {
    accessorKey: 'n_records', header: 'Mapped loci here', sortingFn: (a, b) => +a.original.n_records - +b.original.n_records,
    cell: ({ row }) => +row.original.n_records > 0
      ? <Link className="underline" to={`/search?q=${encodeURIComponent(`${row.original.chromosome}:${row.original.position}`)}`} title={row.original.record_traits}>{row.original.n_records}</Link>
      : <span className="text-wheat-400">0</span>,
  },
  { accessorKey: 'references', header: 'References', cell: ({ row }) => <span className="text-xs">{refs(row.original.references)}</span> },
]

export default function ClonedGenesPage() {
  const { data, loading, error } = useCSV<ClonedGene>('cloned_genes.csv')
  const inLoci = data?.filter((r) => +r.n_records > 0).length ?? 0
  return (
    <div>
      <PageHero eyebrow="Data" title="Cloned genes"
        subtitle={`Genes whose function in ${SPECIES.common} has been shown experimentally (mutants, transgenics, fine mapping to a causal variant), each with its gene model, the trait it controls, the evidence and the mapped loci whose interval contains it.`}
        variant="side" />
      <AsyncBoundary loading={loading} error={error}>
        {data && (
          <p className="mb-4 text-sm text-wheat-700">
            {data.length.toLocaleString()} genes, {inLoci.toLocaleString()} of them inside at least one mapped QTL, GWAS or meta-QTL interval (intervals up to 10 Mb).
            A cloned gene inside a QTL is a ready candidate for that QTL; the <em>Mapped loci here</em> count opens those records.
          </p>
        )}
        <DataTable wrap data={data ?? []} columns={columns} filename={`${SPECIES.db.toLowerCase()}_cloned_genes.csv`} />
        <p className="mt-4 text-xs text-wheat-500">
          Source: the curated gene-function collection of the Legume Information System (LIS datastore, <code>gene_functions</code>), in which curators record
          each gene's symbol, gene model, trait ontology terms, an evidence summary and a confidence score from 1 to 5. Hover a synopsis to read the evidence.
        </p>
      </AsyncBoundary>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import PgddGeneBadge from '../components/PgddGeneBadge'
import { GeneStrip } from '../components/ExprProfile'
import PageHero from '../components/PageHero'
import DataTable from '../components/DataTable'
import AsyncBoundary from '../components/AsyncBoundary'
import GlossaryHeader from '../components/GlossaryHeader'
import { useCSV } from '../lib/useCSV'
import { Position } from '../lib/assemblyView'

interface Eqtl {
  id: string; gene: string; gene_position: string; type: string; distance_kb: string
  chromosome: string; position: string; peak_bp: string; tissue: string; condition: string; population: string
  lod: string; p_value: string; effect: string; r2: string; metaqtl: string
  published_position: string; published_assembly: string; study: string
}

const DOI: Record<string, string> = {
  'Hao et al. 2026': '10.1186/s13059-026-03939-w',
  'Liu et al. 2020': '10.1186/s13059-020-02069-1',
  'Pang et al. 2019': '10.1111/tpj.14193',
  'Pitz et al. 2025': '10.1186/s13059-025-03768-3',
}
const isModel = (g: string) => /^Zm00001eb\d{6}$/.test(g)

const columns: ColumnDef<Eqtl, any>[] = [
  { accessorKey: 'id', header: 'ID' },
  {
    accessorKey: 'gene', header: 'Gene controlled',
    cell: ({ row }) => (
      <span className="inline-flex items-center gap-1.5">
        <span className="font-medium">{row.original.gene}</span>
        {isModel(row.original.gene) && <PgddGeneBadge id={row.original.gene} />}
      </span>
    ),
  },
  {
    id: 'expression', header: () => <GlossaryHeader label="Expression" term="gene_expression" />,
    cell: ({ row }) => isModel(row.original.gene) ? <GeneStrip id={row.original.gene} /> : <span className="text-wheat-300">—</span>,
  },
  { accessorKey: 'gene_position', header: 'Gene position', cell: ({ getValue }) => String(getValue() || '—') },
  { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <span className="badge text-[10px]">{String(getValue() || 'not stated')}</span> },
  { accessorKey: 'chromosome', header: 'eQTL chr' },
  {
    accessorKey: 'position', header: 'eQTL position',
    cell: ({ row }) => <Position chromosome={row.original.chromosome} interval={row.original.position} />,
  },
  { accessorKey: 'tissue', header: 'Tissue' },
  { accessorKey: 'condition', header: 'Stage' },
  { accessorKey: 'population', header: 'Population' },
  { accessorKey: 'lod', header: 'LOD', cell: ({ getValue }) => String(getValue() || '—') },
  { accessorKey: 'p_value', header: 'P', cell: ({ getValue }) => String(getValue() || '—') },
  { accessorKey: 'r2', header: 'R²', cell: ({ getValue }) => String(getValue() || '—') },
  {
    accessorKey: 'metaqtl', header: 'Meta-QTL over the gene',
    cell: ({ getValue }) => {
      const ids = String(getValue() || '').split('; ').filter(Boolean)
      return ids.length ? <span title={ids.join(', ')}>{ids.slice(0, 2).join(', ')}{ids.length > 2 ? ` +${ids.length - 2}` : ''}</span> : '—'
    },
  },
  {
    accessorKey: 'study', header: 'Study',
    cell: ({ getValue }) => {
      const s = String(getValue())
      return DOI[s] ? <a className="underline" href={`https://doi.org/${DOI[s]}`} target="_blank" rel="noreferrer">{s}</a> : s
    },
  },
]

export default function EqtlPage() {
  const { data, loading, error } = useCSV<Eqtl>('eqtl.csv')
  const [type, setType] = useState('all')
  const [tissue, setTissue] = useState('all')
  const [mq, setMq] = useState(false)
  const rows = useMemo(
    () => data.filter((r) => (type === 'all' || r.type === type) && (tissue === 'all' || r.tissue === tissue) && (!mq || r.metaqtl)),
    [data, type, tissue, mq],
  )
  const tissues = useMemo(() => [...new Set(data.map((r) => r.tissue))].sort(), [data])
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-sm ${on ? 'border-wheat-700 bg-wheat-700 text-white' : 'border-wheat-300 text-wheat-700 hover:bg-wheat-100'}`
  return (
    <div>
      <PageHero
        eyebrow="Data"
        title="Expression QTL"
        subtitle="Loci that control how strongly a gene is expressed, from published maize studies. Use them to choose among the genes inside a QTL: a gene whose own expression maps to the same place is a stronger candidate."
        variant="side"
      />
      <AsyncBoundary loading={loading} error={error}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {[['all', 'Cis and trans'], ['cis', 'Cis (near the gene)'], ['trans', 'Trans (elsewhere)']].map(([v, l]) => (
            <button key={v} className={chip(type === v)} aria-pressed={type === v} onClick={() => setType(v)}>{l}</button>
          ))}
          <span className="mx-1 h-5 w-px bg-wheat-200" />
          {['all', ...tissues].map((t) => (
            <button key={t} className={chip(tissue === t)} aria-pressed={tissue === t} onClick={() => setTissue(t)}>{t === 'all' ? 'All tissues' : t[0].toUpperCase() + t.slice(1)}</button>
          ))}
          <span className="mx-1 h-5 w-px bg-wheat-200" />
          <button className={chip(mq)} aria-pressed={mq} onClick={() => setMq(!mq)}>Gene inside a meta-QTL</button>
        </div>
        <DataTable data={rows} columns={columns} filename="maizeqtldb_eqtl.csv" />
        <p className="mt-4 text-xs text-wheat-500">
          Cis and trans are given as each study stated them. Positions are on B73 v5; those published on B73 v3 or v4 were converted, and the published position and gene name are kept in the downloaded file. Pang et al. gave no cis or trans label, so theirs is set by distance (within 1 Mb of the gene is cis). An eQTL shows control of expression, not that the gene causes the trait.
        </p>
      </AsyncBoundary>
    </div>
  )
}

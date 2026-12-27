import { useMemo, useState } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { GitBranch, Info, ExternalLink } from 'lucide-react'
import PageHero from '../components/PageHero'
import DataTable from '../components/DataTable'
import AsyncBoundary from '../components/AsyncBoundary'
import LinkageMapViewer, { MapLocus } from '../components/LinkageMapViewer'
import { useCSV } from '../lib/useCSV'
import { doiUrl } from '../lib/externalLinks'

interface MapRecord {
  map_id: string
  name: string
  source: string
  species: string
  population: string
  n_linkage_groups: string
  n_loci: string
  length_cm: string
  marker_types: string
  year: string
  reference: string
  doi: string
  url: string
}

const columns: ColumnDef<MapRecord, any>[] = [
  { accessorKey: 'name', header: 'Map' },
  { accessorKey: 'species', header: 'Species' },
  { accessorKey: 'population', header: 'Population' },
  { accessorKey: 'n_linkage_groups', header: 'LGs' },
  { accessorKey: 'n_loci', header: 'Loci' },
  { accessorKey: 'length_cm', header: 'Length (cM)' },
  { accessorKey: 'marker_types', header: 'Marker types' },
  { accessorKey: 'year', header: 'Year' },
  {
    accessorKey: 'source',
    header: 'Source',
    cell: ({ getValue }) => <span className="badge">{String(getValue() ?? '')}</span>,
  },
  {
    accessorKey: 'url',
    header: 'Record',
    cell: ({ row }) => {
      const r = row.original
      const u = doiUrl(r.doi) ?? (r.url || null)
      if (!u) return <span className="text-wheat-400">—</span>
      return (
        <a className="inline-flex items-center gap-1 underline" href={u} target="_blank" rel="noreferrer">
          {r.doi ? 'paper' : 'LIS datastore'} <ExternalLink className="h-3 w-3" />
        </a>
      )
    },
  },
]

export default function LinkageMapsPage() {
  const maps = useCSV<MapRecord>('maps.csv')
  const loci = useCSV<MapLocus & { map_id: string }>('map_loci.csv')
  const [selected, setSelected] = useState<string | null>(null)
  const [lg, setLg] = useState<string | null>(null)

  const byMap = useMemo(() => {
    const m = new Map<string, MapLocus[]>()
    loci.data.forEach((l) => {
      const id = (l as any).map_id
      if (!m.has(id)) m.set(id, [])
      m.get(id)!.push(l)
    })
    return m
  }, [loci.data])

  const active = selected ?? maps.data.find((m) => byMap.has(m.map_id))?.map_id ?? null
  const activeMap = maps.data.find((m) => m.map_id === active) ?? null
  const activeLoci = active ? byMap.get(active) ?? [] : []

  const stats = useMemo(() => ({
    maps: maps.data.length,
    withLoci: maps.data.filter((m) => byMap.has(m.map_id)).length,
    loci: loci.data.length,
    // Markers across every catalogued map.
    catalogued: maps.data.reduce((n, m) => n + (Number(m.n_loci) || 0), 0),
  }), [maps.data, loci.data, byMap])

  return (
    <div>
      <PageHero
        eyebrow="Data"
        title="Genetic & linkage maps"
        subtitle="The genetic maps behind the mapped QTL, with every marker position: the consensus maps (GmComposite1999, GmComposite2003) and the population maps of individual studies. QTL given only in cM were placed on B73 RefGen_v5 through these maps."
        variant="side"
      />

      <AsyncBoundary loading={maps.loading || loci.loading} error={maps.error ?? loci.error}>
        {maps.data.length === 0 ? (
          <div className="card flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 flex-shrink-0 text-wheat-500" />
            <div className="text-sm text-wheat-700">
              <p className="font-semibold text-wheat-900">No maps to show.</p>
              <p className="mt-1">
                The map table could not be loaded. Try again, or take the maps from the Downloads page.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 grid gap-4 sm:grid-cols-4">
              <Stat label="Maps" value={stats.maps} />
              <Stat label="Viewable (marker order)" value={stats.withLoci} />
              <Stat label="Plotted loci" value={stats.loci} />
              <Stat label="Catalogued markers" value={stats.catalogued} />
            </div>

            {activeMap && activeLoci.length > 0 && (
              <div className="card mb-6">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-semibold text-wheat-900">
                    <GitBranch className="h-4 w-4" /> {activeMap.name}
                  </h3>
                  <span className="text-xs text-wheat-500">
                    {activeMap.population} · {activeMap.n_loci} loci · {activeMap.source}
                  </span>
                </div>
                <LinkageMapViewer
                  loci={activeLoci}
                  name={activeMap.name}
                  focusGroup={lg}
                  onFocusGroup={setLg}
                />
                {activeMap.reference && (
                  <p className="mt-3 text-xs text-wheat-600">Source: {activeMap.reference}</p>
                )}
              </div>
            )}

            <div className="card mb-4 flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium uppercase tracking-wider text-wheat-600">Map</label>
              <select className="input w-auto" value={active ?? ''}
                      onChange={(e) => { setSelected(e.target.value); setLg(null) }}>
                <optgroup label="Maps with marker positions">
                  {maps.data.filter((m) => byMap.has(m.map_id)).map((m) => (
                    <option key={m.map_id} value={m.map_id}>{m.name}</option>
                  ))}
                </optgroup>
                <optgroup label="Catalogue records (metadata only)">
                  {maps.data.filter((m) => !byMap.has(m.map_id)).map((m) => (
                    <option key={m.map_id} value={m.map_id} disabled>{m.name}</option>
                  ))}
                </optgroup>
              </select>
              <span className="text-xs text-wheat-500">
                {stats.withLoci} of {stats.maps} maps have marker positions available to plot;
                the rest are catalogued with a link to their full record.
              </span>
              <a className="btn ml-auto text-xs" target="_blank" rel="noreferrer"
                 href="https://data.legumeinfo.org/Glycine/max/maps/">
                <ExternalLink className="h-3.5 w-3.5" /> MaizeGDB maps (LIS datastore)
              </a>
            </div>

            <DataTable data={maps.data} columns={columns} filename="maizeqtldb_maps.csv" pageSize={25} />
          </>
        )}
      </AsyncBoundary>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card flex flex-col items-center justify-center py-5 text-center">
      <span className="text-2xl font-bold text-wheat-800">{value.toLocaleString()}</span>
      <span className="mt-1 text-xs font-medium uppercase tracking-wide text-wheat-600">{label}</span>
    </div>
  )
}

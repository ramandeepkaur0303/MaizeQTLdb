import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { useCSV } from '../lib/useCSV'
import LinkageMapViewer from './LinkageMapViewer'

interface Row { marker: string; chromosome: string; position_cm: string; n_maps: string; placed_by: string; maps: string; genome_position: string }
interface Src { map: string; role: string; groups: string; groups_used: string; markers: string; anchors: string; added: string; loo_median_cM: string; loo_p90_cM: string }

const file = (f: string) => `${import.meta.env.BASE_URL}data/${f}`
const pretty = (id: string) => id.replace(/^(PGR_|mixed\.map\.)/, '').replace(/\.map\./, ', ').replace(/_x_/g, ' × ').replace(/_/g, ' ')
const n = (v: number) => v.toLocaleString()

/** The species consensus map: view it, look a marker up, download it, and see what went into it. */
export default function ConsensusMap({ species }: { species: string }) {
  const map = useCSV<Row>('consensus_map.csv')
  const src = useCSV<Src>('consensus_map_sources.csv')
  const [lg, setLg] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [hl, setHl] = useState('')
  const loci = useMemo(() => map.data.map((r) => ({ marker: r.marker, linkage_group: r.chromosome, position_cm: r.position_cm })), [map.data])
  const facts = useMemo(() => {
    const end = new Map<string, number>()
    map.data.forEach((r) => end.set(r.chromosome, Math.max(end.get(r.chromosome) ?? 0, Number(r.position_cm))))
    return { len: [...end.values()].reduce((a, b) => a + b, 0), chr: end.size, multi: map.data.filter((r) => Number(r.n_maps) > 1).length }
  }, [map.data])
  const hits = useMemo(() => {
    const k = q.trim().toUpperCase()
    return k.length < 2 ? [] : map.data.filter((r) => r.marker.toUpperCase().includes(k)).slice(0, 8)
  }, [q, map.data])
  if (map.loading || src.loading) return <div className="card mb-6 text-sm text-wheat-600">Loading the consensus map…</div>
  if (!map.data.length) return null
  const used = src.data.filter((s) => s.role === 'framework' || s.role === 'projected')
  const frame = src.data.find((s) => s.role === 'framework')
  return (
    <section className="card mb-8" id="consensus">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <h2 className="text-xl font-bold text-wheat-900">{species} consensus map</h2>
          <p className="mt-1 text-sm text-wheat-700">
            {n(map.data.length)} markers on {facts.chr} chromosomes, {n(Math.round(facts.len))} cM, combined from {used.length} published maps.
            {' '}{n(facts.multi)} markers are placed by two or more maps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn text-xs" href={file('consensus_map.csv')} download><Download className="h-3.5 w-3.5" /> Map (CSV)</a>
          <a className="btn text-xs" href={file('consensus_map.mct')} download><Download className="h-3.5 w-3.5" /> MapChart file</a>
          <a className="btn text-xs" href={file('consensus_map_sources.csv')} download><Download className="h-3.5 w-3.5" /> Source maps (CSV)</a>
        </div>
      </div>
      <label className="mt-4 flex max-w-md items-center gap-2">
        <Search className="h-4 w-4 flex-shrink-0 text-wheat-500" />
        <input className="input w-full" placeholder={`Find a marker, for example ${map.data[Math.floor(map.data.length / 3)].marker}`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a marker on the consensus map" />
      </label>
      {q.trim().length > 1 && (
        <ul className="mt-2 divide-y divide-wheat-100 text-sm">
          {hits.length === 0 && <li className="py-1.5 text-wheat-600">No marker on the consensus map matches “{q.trim()}”.</li>}
          {hits.map((r) => (
            <li key={r.marker + r.chromosome} className="flex flex-wrap items-baseline gap-x-4 py-1.5">
              <button className="font-semibold underline" onClick={() => { setHl(r.marker); setLg(r.chromosome) }}>{r.marker}</button>
              <span>{r.chromosome}, {r.position_cm} cM</span>
              {r.genome_position && <span className="text-wheat-600">genome {r.genome_position.replace(/:(\d+)$/, (_, b) => `: ${(Number(b) / 1e6).toFixed(2)} Mb`)}</span>}
              <span className="text-xs text-wheat-500">on {r.n_maps} map{r.n_maps === '1' ? '' : 's'}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5"><LinkageMapViewer loci={loci} name={`${species} consensus map`} highlight={hl} focusGroup={lg} onFocusGroup={setLg} /></div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold text-wheat-900">How it was built, and how well each map fits</summary>
        <p className="mt-2 max-w-3xl text-wheat-700">
          {frame && <>The framework is {pretty(frame.map)}. </>}Every other map was matched to it through shared markers, turned round where its order ran the other way,
          and its remaining markers were placed between the shared ones in proportion. As a check, each shared marker was left out in turn and
          predicted from the others; the error column gives the typical distance in cM. Maps that shared too few markers or disagreed too much were left out.
          Placed markers are estimates: use them to compare studies, not for fine mapping.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-wheat-200 text-wheat-600"><th className="py-1.5 pr-4">Map</th><th className="pr-4">Use</th><th className="pr-4">Groups used</th><th className="pr-4">Markers</th><th className="pr-4">Shared, same order</th><th className="pr-4">Markers added</th><th>Typical error (cM)</th></tr></thead>
            <tbody>{src.data.map((s) => (
              <tr key={s.map} className="border-b border-wheat-100"><td className="py-1.5 pr-4">{pretty(s.map)}</td><td className="pr-4">{s.role}</td><td className="pr-4">{s.groups_used} of {s.groups}</td><td className="pr-4">{n(Number(s.markers))}</td><td className="pr-4">{s.anchors}</td><td className="pr-4">{s.added}</td><td>{s.loo_median_cM}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </section>
  )
}

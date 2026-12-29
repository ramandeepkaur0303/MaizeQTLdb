import { useEffect, useMemo, useState } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import PageHero from '../components/PageHero'
import DataTable from '../components/DataTable'
import AsyncBoundary from '../components/AsyncBoundary'
import { useCSV } from '../lib/useCSV'
import { SPECIES } from '../lib/species'

export interface Marker {
  marker: string; kind: string; status: string; forward: string; reverse: string; extra_primer: string
  kasp_tail: string; enzyme: string; note: string; pmcid: string; reference: string; doi: string; year: string; source_file: string
}

const WHAT: Record<string, string> = {
  KASP: 'Two allele-specific forward primers with the standard FAM and HEX tails, and one common reverse primer.',
  CAPS: 'The product is cut with a restriction enzyme; the alleles differ in fragment length.',
  dCAPS: 'A mismatch in the primer creates the restriction site, so a SNP can be cut.',
  HRM: 'The alleles are told apart by the melting curve of a short product.',
  TaqMan: 'A labelled probe reports each allele during the reaction.',
  SCAR: 'A single band amplified from a sequenced region, scored as present or absent.',
  'allele-specific PCR': 'One primer sits on the variant base, so it amplifies only one allele.',
  InDel: 'An insertion or deletion scored as a difference in product size on a gel.',
  SSR: 'A microsatellite scored by the length of its repeat.',
  'SNP assay': 'A SNP typed by the assay the paper describes.',
}
/** Put text on the clipboard; falls back to a hidden textarea where the clipboard API is blocked. */
async function copy(text: string) {
  try { await navigator.clipboard.writeText(text) } catch {
    const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'
    document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t)
  }
}
/** A primer printed as published, with a one-click copy, so a reader never retypes a sequence. */
function Seq({ s, what }: { s: string; what: string }) {
  const [done, setDone] = useState(false)
  if (!s) return <span className="text-wheat-400">—</span>
  return (
    <button type="button" title={`Copy the ${what} primer`} className="group inline-flex items-center gap-1 text-left"
      onClick={async () => { await copy(s); setDone(true); setTimeout(() => setDone(false), 1200) }}>
      <code className="whitespace-nowrap text-[11px] tracking-tight underline decoration-dotted decoration-current/40 group-hover:decoration-current">{s}</code>
      <span className="text-[10px] text-wheat-500">{done ? 'copied' : 'copy'}</span>
    </button>
  )
}
/** Everything about one marker, as a block a reader can paste into an order form or a lab notebook. */
const asText = (r: Marker) => [
  `Marker: ${r.marker}`, `Assay: ${r.kind}`, r.status ? `Status: ${r.status}` : '',
  r.forward ? `Forward: ${r.forward}` : '', r.reverse ? `Reverse: ${r.reverse}` : '',
  r.extra_primer ? `Third primer: ${r.extra_primer}` : '', r.enzyme ? `Enzyme: ${r.enzyme}` : '',
  r.reference ? `Paper: ${r.reference}` : '', r.doi ? `DOI: https://doi.org/${r.doi}` : `PMC: ${r.pmcid}`,
].filter(Boolean).join('\n')

const columns: ColumnDef<Marker>[] = [
  { accessorKey: 'marker', header: 'Marker', cell: ({ row }) => <span className="font-medium">{row.original.marker}</span> },
  { accessorKey: 'kind', header: 'Assay', cell: ({ row }) => <span className="badge" title={WHAT[row.original.kind] ?? ''}>{row.original.kind ?? ''}</span> },
  { accessorKey: 'status', header: 'Status', cell: ({ row }) => <span className="text-sm">{row.original.status ?? ''}</span> },
  { accessorKey: 'forward', header: 'Forward primer', cell: ({ row }) => <Seq s={row.original.forward} what="forward" /> },
  { accessorKey: 'reverse', header: 'Reverse primer', cell: ({ row }) => <Seq s={row.original.reverse} what="reverse" /> },
  { accessorKey: 'extra_primer', header: 'Third primer', cell: ({ row }) => <Seq s={row.original.extra_primer} what="third" /> },
  { accessorKey: 'enzyme', header: 'Enzyme', cell: ({ row }) => row.original.enzyme || <span className="text-wheat-400">—</span> },
  {
    id: 'copy', header: 'Copy', enableSorting: false,
    cell: ({ row }) => <CopyRow r={row.original} />,
  },
  {
    accessorKey: 'reference', header: 'Paper',
    cell: ({ row }) => row.original.doi
      ? <a className="text-xs underline" href={`https://doi.org/${row.original.doi}`} target="_blank" rel="noreferrer">{row.original.reference || row.original.doi}</a>
      : <a className="text-xs underline" href={`https://www.ncbi.nlm.nih.gov/pmc/articles/${row.original.pmcid}/`} target="_blank" rel="noreferrer">{row.original.reference || row.original.pmcid}</a>,
  },
]

function CopyRow({ r }: { r: Marker }) {
  const [done, setDone] = useState(false)
  return (
    <button type="button" className="badge whitespace-nowrap" title="Copy this marker and its primers"
      onClick={async () => { await copy(asText(r)); setDone(true); setTimeout(() => setDone(false), 1200) }}>
      {done ? 'copied' : 'copy marker'}
    </button>
  )
}

export default function MarkersPage() {
  // Where the papers published whole genome-wide panels the full table runs to tens of megabytes, which no
  // browser should parse before showing anything. For those crops the build keeps the tested assays in
  // markers.csv and the complete set in markers_all.csv, which this page fetches when the reader asks.
  const [all, setAll] = useState(false)
  const [hasAll, setHasAll] = useState(false)
  useEffect(() => {
    let live = true
    fetch(`${import.meta.env.BASE_URL}data/markers_all.csv`, { method: 'HEAD' })
      .then((r) => { if (live && r.ok) setHasAll(true) })
      .catch(() => undefined)
    return () => { live = false }
  }, [])
  const { data, loading, error } = useCSV<Marker>(all ? 'markers_all.csv' : 'markers.csv')
  const [kind, setKind] = useState('all')
  const [only, setOnly] = useState(false)
  const kinds = useMemo(() => Array.from(new Set((data ?? []).map((r) => r.kind).filter(Boolean))).sort(), [data])
  // a CSV reader can hand back a trailing blank row, so every field is read defensively
  const rows = useMemo(() => (data ?? []).filter((r) => r.marker && (kind === 'all' || r.kind === kind) && (!only || (r.status ?? '').startsWith('validated'))), [data, kind, only])
  const tested = (data ?? []).filter((r) => (r.status ?? '').startsWith('validated')).length
  return (
    <div>
      <PageHero eyebrow="Breeding" title="PCR markers"
        subtitle={`Primer pairs published for ${SPECIES.common}: KASP, CAPS and dCAPS, HRM, TaqMan, SCAR, allele-specific PCR, InDel and SSR assays, each with its sequences exactly as printed and a link to the paper.`}
        variant="side" />
      <AsyncBoundary loading={loading} error={error}>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <label className="text-sm">Assay
            <select className="ml-2 rounded border border-wheat-300 px-2 py-1" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">all</option>
              {kinds.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </label>
          <label className="text-sm"><input type="checkbox" className="mr-2" checked={only} onChange={(e) => setOnly(e.target.checked)} />only assays the paper tested on plants</label>
          <span className="text-sm text-wheat-700">{rows.length.toLocaleString()} of {(data ?? []).length.toLocaleString()} shown</span>
          {hasAll && !all && (
            <button type="button" className="badge" title="Also load the assays designed from the genome but not tested in their paper"
              onClick={() => setAll(true)}>
              load every published marker
            </button>
          )}
          <button type="button" className="badge" title="Copy every marker shown, as a tab-separated table"
            onClick={() => copy(['marker\tassay\tstatus\tforward\treverse\tthird\tenzyme\tpaper\tdoi',
              ...rows.map((r) => [r.marker, r.kind, r.status, r.forward, r.reverse, r.extra_primer, r.enzyme, r.reference, r.doi].join('\t'))].join('\n'))}>
            copy all shown
          </button>
          <a className="badge" download={`${SPECIES.db.toLowerCase()}_markers.csv`}
            href={URL.createObjectURL(new Blob([
              ['marker,assay,status,forward,reverse,third_primer,enzyme,kasp_tail,paper,doi,year,pmcid',
                ...rows.map((r) => [r.marker, r.kind, r.status, r.forward, r.reverse, r.extra_primer, r.enzyme, r.kasp_tail, r.reference, r.doi, r.year, r.pmcid]
                  .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n')], { type: 'text/csv' }))}>
            download these markers
          </a>
        </div>
        <DataTable wrap data={rows} columns={columns} filename={`${SPECIES.db.toLowerCase()}_markers.csv`} />
        <p className="mt-4 text-xs text-wheat-500">
          Sequences are copied from the paper's own table and are not re-designed here. {tested.toLocaleString()} of these assays were tested on plants in the paper that published them; the rest were
          designed from a genome or reported without a test, which the status column says. Check the paper before ordering primers: annealing temperature, product size and the scoring method are given there.
        </p>
      </AsyncBoundary>
    </div>
  )
}

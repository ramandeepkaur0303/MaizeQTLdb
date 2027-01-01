import Papa from 'papaparse'
import { dataUrl } from './dataUrl'

const cache = new Map<string, unknown[]>()
// tables served compressed: the plain file is over the 100 MB a repository accepts (scripts/pack_qtl.mjs)
const PACKED = new Set(['qtl.csv'])
const SLICE = 600_000 // characters read before the page gets a turn to respond

/** Text of a response whose body may be gzipped; some servers unpack it themselves, so look at the bytes. */
async function textOf(res: Response): Promise<string> {
  const body = await res.arrayBuffer()
  const b = new Uint8Array(body, 0, Math.min(2, body.byteLength))
  if (b[0] !== 0x1f || b[1] !== 0x8b) return new TextDecoder().decode(body)
  return new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
}

/** Parse a CSV in slices cut at row ends (never inside quotes), so large tables do not freeze the page. */
export async function parseInSlices<T>(text: string, path = ''): Promise<T[]> {
  const first = text.indexOf('\n')
  const header = first < 0 ? text : text.slice(0, first + 1)
  const rows: T[] = []
  let from = first < 0 ? text.length : first + 1
  while (from < text.length) {
    let quoted = false
    let to = from
    for (; to < text.length; to++) {
      const c = text.charCodeAt(to)
      if (c === 34) quoted = !quoted
      else if (c === 10 && !quoted && to - from >= SLICE) { to++; break }
    }
    const parsed = Papa.parse<T>(header + text.slice(from, to), {
      header: true, skipEmptyLines: true, dynamicTyping: false, delimiter: ',', transformHeader: (h) => h.trim(),
    })
    if (parsed.errors.length) console.warn(`CSV parse warnings for ${path}:`, parsed.errors.slice(0, 3))
    for (const r of parsed.data) if (r) rows.push(r)
    from = to
    if (from < text.length) await new Promise((done) => setTimeout(done, 0))
  }
  return rows
}

export async function loadCSV<T>(path: string): Promise<T[]> {
  if (cache.has(path)) return cache.get(path) as T[]
  const url = dataUrl(PACKED.has(path) ? `${path}.gz` : path)

  // Opening the built index.html straight from disk is the one failure mode
  // that looks like broken data but is not: on file:// every fetch of a
  // relative path is blocked by the browser's origin rules, so every table on
  // every page reports a load failure while the CSVs sit there intact. Say so,
  // rather than letting it surface as an opaque "Failed to fetch".
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    throw new Error(
      'This page was opened directly from a file, and browsers block pages ' +
      'served that way from reading data files. Serve the folder over HTTP ' +
      'instead - "npm run preview" in the project, or ' +
      '"python3 -m http.server" inside dist/ - and open the address it prints.'
    )
  }

  let res: Response
  try {
    res = await fetch(url)
  } catch (e) {
    throw new Error(`Could not reach ${url} (${e instanceof Error ? e.message : String(e)})`)
  }
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`)
  const text = await textOf(res)
  const rows = await parseInSlices<T>(text, path)
  cache.set(path, rows as unknown[])
  return rows
}

export function toCSV<T extends object>(rows: T[]): string {
  return Papa.unparse(rows)
}

export function downloadCSV(filename: string, rows: object[]) {
  const csv = toCSV(rows as Record<string, unknown>[])
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

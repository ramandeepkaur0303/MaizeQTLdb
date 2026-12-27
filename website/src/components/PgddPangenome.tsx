/**
 * PGDD 2.0 species pangenome, read live (no data copied into the site). Self-contained: React + Tailwind only.
 * Shared by every PlantQTLome database; source of truth: PlantQTLome_shared/pangenome/PgddPangenome.tsx.
 *   <PgddPangenome species={[['Hordeum_vulgare', 'Barley']]} accent="#b45309" example="HORVU.MOREX.r3.1HG0000030" />
 */
import { FormEvent, useEffect, useState } from 'react'

const PGDD = 'https://chibba.agtec.uga.edu'
type Acc = { k: number; core_mean: number; core_min: number; core_max: number; pan_mean: number; pan_min: number; pan_max: number }
interface Summary {
  n_genomes: number; n_genes: number; pan_genes: number; core: number; softcore: number; softcore_min: number; shell: number; private: number
  private_note: string; method: string; synteny_share: number; genomes: string[]; species: string[]; frequency: number[]; accumulation: Acc[]
  per_genome: { abbr: string; species: string; genes: number; pan_genes: number; private: number }[]
}
interface Row { id: string; n: number; genes: string[] }
const cache = new Map<string, Promise<Summary>>()
const summary = (sp: string) => {
  if (!cache.has(sp)) cache.set(sp, fetch(`${PGDD}/api/pangenome/genus/${sp}`).then((r) => { if (!r.ok) throw new Error(`PGDD ${r.status}`); return r.json() }))
  return cache.get(sp)!
}
const fmt = (n: number) => n.toLocaleString()
const cls = (n: number, s: Summary) => n >= s.n_genomes ? ['core', '#15803d'] : n >= s.softcore_min ? ['soft-core', '#65a30d'] : n >= 2 ? ['shell (dispensable)', '#d97706'] : ['private', '#b91c1c']

function Accumulation({ s }: { s: Summary }) {
  const W = 640, H = 280, L = 60, B = 38, T = 14, R = 14, a = s.accumulation
  const ym = Math.max(...a.map((d) => d.pan_max)) * 1.05
  const x = (k: number) => L + ((k - 1) / Math.max(1, a.length - 1)) * (W - L - R), y = (v: number) => T + (1 - v / ym) * (H - T - B)
  const band = (lo: (d: Acc) => number, hi: (d: Acc) => number) => a.map((d) => `${x(d.k)},${y(hi(d))}`).join(' ') + ' ' + [...a].reverse().map((d) => `${x(d.k)},${y(lo(d))}`).join(' ')
  const line = (f: (d: Acc) => number) => a.map((d, i) => `${i ? 'L' : 'M'}${x(d.k)},${y(f(d))}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Pan- and core-gene accumulation">
      {[1, 2, 3, 4, 5].map((i) => { const t = (ym / 5) * i; return <g key={i}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e5e7eb" /><text x={L - 6} y={y(t) + 4} fontSize="11" textAnchor="end" fill="#6b7280">{Math.round(t / 1000)}k</text></g> })}
      <polygon points={band((d) => d.pan_min, (d) => d.pan_max)} fill="#2563eb" opacity=".15" />
      <polygon points={band((d) => d.core_min, (d) => d.core_max)} fill="#16a34a" opacity=".15" />
      <path d={line((d) => d.pan_mean)} fill="none" stroke="#2563eb" strokeWidth="2.5" />
      <path d={line((d) => d.core_mean)} fill="none" stroke="#16a34a" strokeWidth="2.5" />
      {a.filter((d) => d.k === 1 || d.k % Math.ceil(a.length / 10) === 0 || d.k === a.length).map((d) => <text key={d.k} x={x(d.k)} y={H - B + 16} fontSize="11" textAnchor="middle" fill="#6b7280">{d.k}</text>)}
      <text x={(W + L) / 2} y={H - 4} fontSize="12" textAnchor="middle" fill="#374151">Number of genomes</text>
      <text x={W - R} y={y(a[a.length - 1].pan_mean) - 8} fontSize="12" textAnchor="end" fill="#2563eb">pan-genes</text>
      <text x={W - R} y={y(a[a.length - 1].core_mean) - 8} fontSize="12" textAnchor="end" fill="#16a34a">core genes</text>
    </svg>
  )
}

function Frequency({ s }: { s: Summary }) {
  const f = s.frequency.slice(1), W = 640, H = 210, L = 60, B = 34, T = 8, R = 8, ym = Math.max(...f), bw = (W - L - R) / f.length
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Pan-genes by number of genomes">
      {f.map((v, i) => { const h = Math.sqrt(v / ym) * (H - T - B); return <g key={i}><rect x={L + i * bw + 1} y={H - B - h} width={Math.max(1, bw - 2)} height={h} fill={cls(i + 1, s)[1]}><title>{`${i + 1} genome(s): ${fmt(v)} pan-genes`}</title></rect>
        {(i === 0 || (i + 1) % Math.ceil(f.length / 12) === 0 || i === f.length - 1) && <text x={L + i * bw + bw / 2} y={H - B + 14} fontSize="11" textAnchor="middle" fill="#6b7280">{i + 1}</text>}</g> })}
      <text x={(W + L) / 2} y={H - 3} fontSize="12" textAnchor="middle" fill="#374151">Genomes carrying the pan-gene (bar height: square root of count)</text>
    </svg>
  )
}

export function PanGeneLookup({ sp, s, initial = '', example = '' }: { sp: string; s: Summary; initial?: string; example?: string }) {
  const [q, setQ] = useState(initial), [busy, setBusy] = useState(false)
  const [res, setRes] = useState<{ cols: string[]; row: Row | null; q: string; err?: string } | null>(null)
  const go = async (e?: FormEvent) => {
    e?.preventDefault(); if (!q.trim()) return; setBusy(true)
    try {
      const r = await fetch(`${PGDD}/api/pangenome/genus/${sp}/gene?q=${encodeURIComponent(q.trim())}`); const d = await r.json()
      setRes({ cols: d.columns ?? [], row: (d.rows ?? [])[0] ?? null, q: q.trim() })
    } catch (err) { setRes({ cols: [], row: null, q, err: String(err) }) }
    setBusy(false)
  }
  useEffect(() => { if (initial) go() }, [sp]) // eslint-disable-line react-hooks/exhaustive-deps
  const name = (abbr: string) => s.species[s.genomes.indexOf(abbr)] ?? abbr
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="font-semibold">Is a gene core or dispensable?</h3>
      <form onSubmit={go} className="mt-2 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={example ? `Gene ID, e.g. ${example}` : 'Gene ID of any genome in this pangenome'} className="min-w-[16rem] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
        <button className="rounded-lg bg-slate-800 px-4 py-1.5 text-sm font-semibold text-white" disabled={busy}>{busy ? 'Looking up…' : 'Look up'}</button>
      </form>
      {res && (res.err ? <p className="mt-2 text-sm text-red-700">{res.err}</p> : !res.row ? <p className="mt-2 text-sm text-slate-600">{res.q} is not in a pan-gene group of this pangenome.</p> : (() => {
        const [label, color] = cls(res.row.n, s)
        return (
          <div className="mt-3">
            <p className="text-sm font-semibold">{res.q}: present in <span style={{ color }}>{res.row.n} of {s.n_genomes}</span> genomes <span className="ml-1 rounded-full px-2 py-0.5 text-xs text-white" style={{ background: color }}>{label}</span>
              <a className="ml-3 text-xs font-normal underline" href={`${PGDD}/pangenome/genus/${sp}`} target="_blank" rel="noreferrer">{res.row.id} in PGDD 2.0 ↗</a></p>
            <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-1 text-xs">
              {res.cols.map((c, i) => { const g = (res.row!.genes[i] ?? '').split(',').filter(Boolean); return (
                <div key={c} title={g.map((x) => x.replace(/^[A-Za-z0-9]+_/, '')).join('\n') || 'no syntenic copy'} className={`truncate rounded px-1.5 py-0.5 ${g.length ? 'bg-emerald-50 text-slate-800' : 'bg-slate-100 text-slate-400 line-through'}`}>{name(c)}{g.length > 1 ? ` ×${g.length}` : ''}</div>) })}
            </div>
          </div>)
      })())}
    </div>
  )
}

export default function PgddPangenome({ species, accent = '#15803d', example = '', title = true }: { species: [string, string][]; accent?: string; example?: string; title?: boolean }) {
  const [sp, setSp] = useState(species[0]?.[0] ?? '')
  const [s, setS] = useState<Summary | null>(null), [err, setErr] = useState('')
  useEffect(() => { setS(null); setErr(''); summary(sp).then(setS).catch((e) => setErr(String(e))) }, [sp])
  return (
    <div className="space-y-5">
      {title && <div>
        <h1 className="text-2xl font-black" style={{ color: accent }}>Pangenome</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">Which genes every sequenced genome shares and which are dispensable: the PGDD 2.0 synteny-based pangenome (pan-genes are unions of MCScanX anchor pairs between genomes), read live from <a className="underline" href={`${PGDD}/pangenome`} target="_blank" rel="noreferrer">PGDD 2.0</a>.</p>
      </div>}
      {species.length > 1 && <div className="flex flex-wrap gap-1">{species.map(([c, l]) => <button key={c} onClick={() => setSp(c)} className="rounded-full border px-3 py-1 text-xs font-semibold" style={sp === c ? { background: accent, color: '#fff', borderColor: accent } : undefined}>{l}</button>)}</div>}
      {err && <p className="text-sm text-red-700">Could not load the pangenome from PGDD 2.0 ({err}).</p>}
      {!s && !err && <p className="text-sm text-slate-500">Loading the pangenome from PGDD 2.0…</p>}
      {s && <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {([['Genomes', s.n_genomes], ['Genes', s.n_genes], ['Pan-genes', s.pan_genes], ['Core', s.core], [`Soft-core (≥${s.softcore_min})`, s.softcore], ['Shell', s.shell]] as [string, number][]).map(([k, v]) =>
            <div key={k} className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm"><div className="text-2xl font-black" style={{ color: accent }}>{fmt(v)}</div><div className="text-xs text-slate-600">{k}</div></div>)}
        </div>
        <PanGeneLookup sp={sp} s={s} example={example} />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="mb-1 font-semibold">Pan- and core-gene accumulation</h3><Accumulation s={s} /><p className="text-xs text-slate-500">Mean over random genome orders, range shaded. A pan-gene curve still rising means more genomes would add more genes.</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="mb-1 font-semibold">How many genomes carry each pan-gene</h3><Frequency s={s} /><p className="text-xs text-slate-500">{fmt(s.private)} private pan-genes are in one genome only ({s.private_note}).</p></div>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 font-semibold">Genomes ({s.n_genomes})</h3>
          <table className="w-full text-sm"><thead><tr className="text-left text-xs uppercase text-slate-500"><th className="py-1">Genome</th><th>PGDD code</th><th className="text-right">Genes</th><th className="text-right">Pan-genes</th><th className="text-right">Private</th></tr></thead>
            <tbody>{s.per_genome.map((g) => <tr key={g.abbr} className="border-t border-slate-100"><td className="py-1">{g.species}</td><td className="font-mono text-xs">{g.abbr}</td><td className="text-right">{fmt(g.genes)}</td><td className="text-right">{fmt(g.pan_genes)}</td><td className="text-right">{fmt(g.private)}</td></tr>)}</tbody></table>
        </div>
        <p className="text-sm text-slate-600">Method: {s.method}; {Math.round(s.synteny_share * 100)}% of genes fall in collinear blocks. <a className="underline" href={`${PGDD}/pangenome/genus/${sp}`} target="_blank" rel="noreferrer">Open this pangenome in PGDD 2.0 (synteny viewer, pairwise plots) ↗</a></p>
      </>}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHero from '../components/PageHero'
import AsyncBoundary from '../components/AsyncBoundary'
import { useCSV } from '../lib/useCSV'
import { QTLRecord } from '../lib/types'
import { ASSEMBLIES, DEFAULT_ASSEMBLY } from '../lib/assemblies'
import { CHROMOSOMES } from '../lib/expression'

type Pt = { chr: string; pos: number; x: number; y: number; r: QTLRecord }
const COLORS = ['#1d804f', '#7fb89a']

function midpoint(s: string): number | null {
  const m = String(s || '').replace(/,/g, '').match(/^(\d+)(?:\s*-\s*(\d+))?$/)
  if (!m) return null
  return m[2] ? (+m[1] + +m[2]) / 2 : +m[1]
}

export default function ManhattanPage() {
  const { data, loading, error } = useCSV<QTLRecord>('qtl.csv')
  const nav = useNavigate()
  const [trait, setTrait] = useState('')
  const [source, setSource] = useState('')
  const [thr, setThr] = useState(7.3)
  const [hover, setHover] = useState<{ p: Pt; x: number; y: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const [w, setW] = useState(1000)
  const H = 460, L = 56, R = 16, T = 16, B = 44

  const lengths = ASSEMBLIES[DEFAULT_ASSEMBLY].lengths as Record<string, number>
  const offsets = useMemo(() => {
    const o: Record<string, number> = {}; let acc = 0
    CHROMOSOMES.forEach((c) => { o[c] = acc; acc += lengths[c] ?? 0 })
    return { o, total: acc }
  }, [lengths])

  const gwas = useMemo(() => data.filter((r) => (r as any).record_type === 'GWAS' && r.chromosome && Number(r.p_value) > 0 && midpoint(r.position_interval ?? "") !== null), [data])
  const traits = useMemo(() => [...new Set(gwas.map((r) => r.trait))].sort(), [gwas])
  const sources = useMemo(() => [...new Set(gwas.map((r) => (r.source_file || '').split(' (')[0]))].sort(), [gwas])
  const pts = useMemo(() => gwas
    .filter((r) => (!trait || r.trait === trait) && (!source || (r.source_file || '').startsWith(source)))
    .map((r) => { const pos = midpoint(r.position_interval ?? "")!; return { chr: r.chromosome, pos, x: offsets.o[r.chromosome] + pos, y: -Math.log10(Number(r.p_value)), r } })
    .filter((p) => Number.isFinite(p.y) && p.y > 0), [gwas, trait, source, offsets])
  const ymax = Math.max(10, Math.ceil(Math.min(60, Math.max(0, ...pts.map((p) => p.y))) + 1))

  useEffect(() => {
    const ro = new ResizeObserver((e) => setW(Math.max(600, e[0].contentRect.width)))
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const sx = (x: number) => L + (x / offsets.total) * (w - L - R)
  const sy = (y: number) => T + (1 - Math.min(y, ymax) / ymax) * (H - T - B)

  useEffect(() => {
    const c = cv.current; if (!c) return
    const dpr = window.devicePixelRatio || 1
    c.width = w * dpr; c.height = H * dpr; c.style.width = `${w}px`; c.style.height = `${H}px`
    const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, H)
    g.font = '12px "Plus Jakarta Sans", system-ui'; g.fillStyle = '#6b7886'; g.strokeStyle = '#e4e9ee'
    for (let v = 0; v <= ymax; v += ymax > 30 ? 10 : 2) { const y = sy(v); g.beginPath(); g.moveTo(L, y); g.lineTo(w - R, y); g.stroke(); g.fillText(String(v), L - 26, y + 4) }
    g.save(); g.translate(14, (H - B) / 2 + 20); g.rotate(-Math.PI / 2); g.fillText('−log₁₀ P', 0, 0); g.restore()
    CHROMOSOMES.forEach((ch, i) => {
      const a = sx(offsets.o[ch]), b = sx(offsets.o[ch] + (lengths[ch] ?? 0))
      if (i % 2) { g.fillStyle = '#f5f7f9'; g.fillRect(a, T, b - a, H - T - B) }
      g.fillStyle = '#4b5765'; g.textAlign = 'center'; g.fillText(ch.replace(/^(Gm|Chr)0?/, ''), (a + b) / 2, H - B + 18); g.textAlign = 'left'
    })
    g.fillStyle = '#4b5765'; g.textAlign = 'center'; g.fillText('Chromosome (B73 RefGen_v5)', (L + w - R) / 2, H - 6); g.textAlign = 'left'
    pts.forEach((p) => {
      g.fillStyle = p.y >= thr ? (CHROMOSOMES.indexOf(p.chr) % 2 ? '#0f5a37' : '#1d804f') : COLORS[CHROMOSOMES.indexOf(p.chr) % 2]
      g.globalAlpha = p.y >= thr ? 0.95 : 0.55
      g.beginPath(); g.arc(sx(p.x), sy(p.y), p.y >= thr ? 3.2 : 2.4, 0, 6.283); g.fill()
    })
    g.globalAlpha = 1; g.strokeStyle = '#dc2626'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(L, sy(thr)); g.lineTo(w - R, sy(thr)); g.stroke(); g.setLineDash([])
  }, [pts, w, thr, ymax, offsets, lengths])

  const nearest = (ex: number, ey: number) => {
    let best: Pt | null = null, d = 64
    for (const p of pts) { const dx = sx(p.x) - ex, dy = sy(p.y) - ey, dd = dx * dx + dy * dy; if (dd < d) { d = dd; best = p } }
    return best
  }

  return (
    <div>
      <PageHero eyebrow="Explore" title="Manhattan plot"
        subtitle="Every GWAS association with a P-value, at its position on B73 RefGen_v5. Pick a trait or a source to compare studies; points above the dashed line pass the chosen genome-wide threshold. Hover for details, click to open the records around a point." />
      <AsyncBoundary loading={loading} error={error}>
        <div className="card mb-4 flex flex-wrap items-end gap-4">
          <label className="block min-w-[16rem]"><span className="mb-1 block text-sm font-semibold text-wheat-700">Trait</span>
            <select className="input" value={trait} onChange={(e) => setTrait(e.target.value)}><option value="">All traits</option>{traits.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="block min-w-[14rem]"><span className="mb-1 block text-sm font-semibold text-wheat-700">Source</span>
            <select className="input" value={source} onChange={(e) => setSource(e.target.value)}><option value="">All sources</option>{sources.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="block"><span className="mb-1 block text-sm font-semibold text-wheat-700">Threshold (−log₁₀ P)</span>
            <select className="input" value={thr} onChange={(e) => setThr(+e.target.value)}>{[[7.3, '7.3 (P = 5×10⁻⁸)'], [6, '6 (P = 10⁻⁶)'], [5, '5 (P = 10⁻⁵)'], [4, '4 (P = 10⁻⁴)']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <div className="ml-auto text-sm text-wheat-600"><b className="text-wheat-900">{pts.length.toLocaleString()}</b> associations · <b className="text-wheat-900">{pts.filter((p) => p.y >= thr).length.toLocaleString()}</b> above threshold</div>
        </div>
        <div ref={box} className="card relative overflow-hidden p-2">
          <canvas ref={cv} className="cursor-crosshair"
            onMouseMove={(e) => { const b = (e.target as HTMLCanvasElement).getBoundingClientRect(); const p = nearest(e.clientX - b.left, e.clientY - b.top); setHover(p ? { p, x: e.clientX - b.left, y: e.clientY - b.top } : null) }}
            onMouseLeave={() => setHover(null)}
            onClick={() => { if (hover) { const p = hover.p; nav(`/search?q=${encodeURIComponent(`${p.chr}:${Math.round(p.pos / 1e4) / 100} ± 0.5 Mb`)}`) } }} />
          {hover && (
            <div className="pointer-events-none absolute z-10 max-w-xs rounded-lg border border-wheat-200 bg-white p-3 text-xs shadow-lg"
              style={{ left: Math.min(hover.x + 14, w - 260), top: Math.max(8, hover.y - 10) }}>
              <div className="font-semibold text-wheat-900">{hover.p.r.parameter || hover.p.r.trait}</div>
              <div className="text-wheat-600">{hover.p.chr}:{Math.round(hover.p.pos).toLocaleString()} · P = {Number(hover.p.r.p_value).toExponential(2)}</div>
              {hover.p.r.qtl_name && <div className="font-mono text-wheat-700">{hover.p.r.qtl_name}</div>}
              <div className="mt-1 text-wheat-500">{(hover.p.r.reference || hover.p.r.source_file || '').slice(0, 90)}</div>
            </div>
          )}
        </div>
        <p className="mt-3 text-xs text-wheat-500">Each point is a reported association (a lead SNP or a significant marker), not a full genome scan; sources that report only P ≤ a cut-off therefore have no points below it.</p>
      </AsyncBoundary>
    </div>
  )
}

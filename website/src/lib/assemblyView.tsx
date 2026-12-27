/**
 * The assembly a visitor chooses to read coordinates in.
 *
 * Everything in the database is stored on B73 RefGen_v5, because that is the only way
 * records from different studies can be compared. A reader working on another
 * assembly needs the same locus in their own coordinates, so this holds the
 * chosen assembly and converts positions into it through the published
 * alignment blocks (public/data/liftover/). A position in a gap between blocks
 * is reported as not convertible rather than interpolated across it: a gap is
 * exactly where the two assemblies disagree.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react'
import { ASSEMBLIES, DEFAULT_ASSEMBLY } from './assemblies'
import { convert, ensureChain, liftoverManifest } from './liftover'
import { parsePositionInterval } from './map'

const KEY = 'maizeqtldb.assembly'

export interface Projection {
  /** Text to show in place of the stored interval, already formatted. */
  text: string
  ok: boolean
  /** Why a position could not be carried across, when it could not. */
  note?: string
}

interface Ctx {
  assembly: string
  setAssembly: (a: string) => void
  /** Assemblies a reader can switch to: the reference, plus those with a conversion table. */
  options: string[]
  /** True once the conversion table for the chosen assembly is in memory. */
  ready: boolean
  isDefault: boolean
  project: (chromosome: string, interval: string) => Projection | null
  projectPoint: (chromosome: string, bp: number) => number | null
}

const AssemblyCtx = createContext<Ctx | null>(null)

const mb = (bp: number) => (bp / 1e6).toFixed(2)

export function AssemblyProvider({ children }: { children: ReactNode }) {
  const [assembly, setAssemblyState] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_ASSEMBLY
    const saved = window.localStorage.getItem(KEY)
    return saved && ASSEMBLIES[saved] ? saved : DEFAULT_ASSEMBLY
  })
  const [options, setOptions] = useState<string[]>([DEFAULT_ASSEMBLY])
  const [ready, setReady] = useState(assembly === DEFAULT_ASSEMBLY)

  useEffect(() => {
    liftoverManifest().then((m) => {
      const to = new Set<string>([DEFAULT_ASSEMBLY])
      m?.pairs.forEach((p) => {
        if (p.from === DEFAULT_ASSEMBLY && ASSEMBLIES[p.to]) to.add(p.to)
      })
      setOptions(Array.from(to).sort((a, b) => (ASSEMBLIES[b].year - ASSEMBLIES[a].year)))
    })
  }, [])

  useEffect(() => {
    let live = true
    if (assembly === DEFAULT_ASSEMBLY) { setReady(true); return }
    setReady(false)
    ensureChain(DEFAULT_ASSEMBLY, assembly).then((ok) => { if (live) setReady(ok) })
    return () => { live = false }
  }, [assembly])

  const setAssembly = useCallback((a: string) => {
    setAssemblyState(a)
    try { window.localStorage.setItem(KEY, a) } catch { /* private browsing */ }
  }, [])

  const projectPoint = useCallback((chromosome: string, bp: number) => {
    if (assembly === DEFAULT_ASSEMBLY) return bp
    const r = convert(chromosome, bp, DEFAULT_ASSEMBLY, assembly)
    return r.ok ? r.position : null
  }, [assembly])

  const project = useCallback((chromosome: string, interval: string): Projection | null => {
    if (assembly === DEFAULT_ASSEMBLY) return null
    const p = parsePositionInterval(interval || '')
    const start = p.start ?? p.point
    const end = p.end ?? p.point
    if (start === null || end === null || !chromosome) return null
    if (!ready) return { text: 'converting…', ok: false }
    const a = convert(chromosome, start, DEFAULT_ASSEMBLY, assembly)
    const b = start === end ? a : convert(chromosome, end, DEFAULT_ASSEMBLY, assembly)
    if (!a.ok || !b.ok) {
      return {
        text: 'no equivalent',
        ok: false,
        note: `This position falls between the blocks that align B73 RefGen_v5 to ${assembly}; the two ` +
          `assemblies do not correspond here, so no ${assembly} position can be given. ` +
          `On B73 RefGen_v5 it is ${chromosome}:${mb(start)}–${mb(end)} Mb.`,
      }
    }
    const lo = Math.min(a.position, b.position)
    const hi = Math.max(a.position, b.position)
    return {
      text: lo === hi ? `${mb(lo)} Mb` : `${mb(lo)}–${mb(hi)} Mb`,
      ok: true,
      note: `Converted from B73 RefGen_v5 ${chromosome}:${mb(start)}–${mb(end)} Mb through the aligned blocks.`,
    }
  }, [assembly, ready])

  const value = useMemo<Ctx>(() => ({
    assembly, setAssembly, options, ready,
    isDefault: assembly === DEFAULT_ASSEMBLY, project, projectPoint,
  }), [assembly, setAssembly, options, ready, project, projectPoint])

  return <AssemblyCtx.Provider value={value}>{children}</AssemblyCtx.Provider>
}

export function useAssemblyView(): Ctx {
  const c = useContext(AssemblyCtx)
  if (c) return c
  // Outside the provider (tests, isolated renders) nothing is converted.
  return {
    assembly: DEFAULT_ASSEMBLY, setAssembly: () => {}, options: [DEFAULT_ASSEMBLY],
    ready: true, isDefault: true, project: () => null, projectPoint: (_c, bp) => bp,
  }
}

/** The position cell: the stored B73 RefGen_v5 interval, or the same locus in the chosen assembly. */
export function Position(
  { chromosome, interval, fallback }:
  { chromosome?: string | null; interval?: string | null; fallback?: ReactNode },
) {
  const { isDefault, assembly, project } = useAssemblyView()
  const p = isDefault || !chromosome ? null : project(chromosome, interval || '')
  if (!p) return <>{fallback ?? interval}</>
  return (
    <span title={p.note ?? ''} className={p.ok ? undefined : 'text-wheat-500'}>
      {p.text}
      <span className="ml-1 text-[10px] uppercase tracking-wide text-wheat-400">{assembly}</span>
    </span>
  )
}

export function AssemblySelect({ className = '' }: { className?: string }) {
  const { assembly, setAssembly, options, ready } = useAssemblyView()
  if (options.length < 2) return null
  return (
    <label className={`flex items-center gap-1.5 text-xs text-wheat-600 ${className}`}>
      <span className="hidden sm:inline">Coordinates</span>
      <select
        aria-label="Show coordinates on this assembly"
        className="rounded-md border border-wheat-200 bg-white px-1.5 py-1 text-xs text-wheat-800"
        value={assembly}
        onChange={(e) => setAssembly(e.target.value)}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}{ASSEMBLIES[o]?.primary ? ' (reference)' : ''}
          </option>
        ))}
      </select>
      {!ready && <span className="text-wheat-400">loading…</span>}
    </label>
  )
}

import { useEffect, useState } from 'react'

/** A number that counts up once when it first has a value. Shows the final value at once for reduced motion. */
export default function CountUp({ value }: { value: number }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!value || matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(value); return }
    let id = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 1100))
      setV(Math.round(value * (1 - (1 - p) ** 4)))
      if (p < 1) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [value])
  return <>{v.toLocaleString()}</>
}

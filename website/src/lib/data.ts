import Papa from 'papaparse'

const cache = new Map<string, Promise<unknown>>()

export function dataUrl(rel: string): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.replace(/\/$/, '')}/data/${rel.replace(/^\//, '')}`
}

export function fetchJson<T>(rel: string): Promise<T> {
  const key = `json:${rel}`
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(dataUrl(rel)).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} for ${rel}`)
        return r.json()
      }),
    )
  }
  return cache.get(key) as Promise<T>
}

export function fetchCsv<T = Record<string, string>>(rel: string): Promise<T[]> {
  const key = `csv:${rel}`
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(dataUrl(rel))
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} for ${rel}`)
          return r.text()
        })
        .then(
          (text) =>
            new Promise<T[]>((resolve, reject) => {
              Papa.parse<T>(text, {
                header: true,
                skipEmptyLines: true,
                complete: (res) => resolve(res.data),
                error: (err: Error) => reject(err),
              })
            }),
        ),
    )
  }
  return cache.get(key) as Promise<T[]>
}

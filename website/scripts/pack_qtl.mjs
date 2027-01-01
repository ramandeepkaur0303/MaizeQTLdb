// qtl.csv is over the 100 MB a repository accepts, so the repository and the site carry qtl.csv.gz.
// Where qtl.csv exists it is the source and the .gz is written from it; in a fresh clone the .gz is unpacked,
// because the build and the data scripts read qtl.csv. vite.config.ts leaves the plain file out of the build.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'

const f = 'public/data/qtl.csv'
if (existsSync(f)) {
  const raw = readFileSync(f), gz = gzipSync(raw, { level: 9 })
  if (!gunzipSync(gz).equals(raw)) throw new Error('the packed table does not unpack to the same bytes')
  writeFileSync(`${f}.gz`, gz)
  console.log(`qtl.csv.gz ${(gz.length / 1e6).toFixed(1)} MB from ${(raw.length / 1e6).toFixed(1)} MB`)
} else writeFileSync(f, gunzipSync(readFileSync(`${f}.gz`)))

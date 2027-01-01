// Totals for the home page, written once at build time so visitors do not download the whole QTL table.
// Uses the site's own trait rules (src/lib/map.ts). Run by "npm run build" before the site is bundled.
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import Papa from 'papaparse'

const out = await build({
  stdin: { contents: "export { normalizeTrait } from './src/lib/map'", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, format: 'esm', platform: 'node', define: { 'import.meta.env': '{"BASE_URL":"/"}' },
})
const { normalizeTrait } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64'))
const read = (f) => { try { return Papa.parse(readFileSync(`public/data/${f}`, 'utf8'), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim() }).data } catch { return [] } }
const qtl = read('qtl.csv'), mqtl = read('metaqtl.csv')
const traits = new Map()
let gwas = 0, placed = 0
for (const r of qtl) {
  const t = normalizeTrait(r)
  traits.set(t, (traits.get(t) ?? 0) + 1)
  if (r.record_type === 'GWAS') gwas++
  if (r.chromosome && r.position_interval) placed++
}
// a table compiled from earlier papers adds loci, not a study of its own
const stats = {
  qtl: qtl.length - gwas, gwas, mqtl: mqtl.length, placed,
  studies: new Set([...qtl.filter((r) => !/compiled from earlier/.test(r.evidence || '')), ...mqtl].map((r) => (r.doi || r.reference || '').toLowerCase()).filter(Boolean)).size,
  traits: [...traits].filter(([t]) => t !== 'Other').sort((a, b) => b[1] - a[1]),
  cloned: read('cloned_genes.csv').length,
  pubs: read('publications.csv').filter((r) => +r.records > 0).length,
}
writeFileSync('public/data/home_stats.json', JSON.stringify(stats))
console.log('home_stats.json', stats.qtl + stats.gwas, 'records', stats.traits.length, 'trait groups')

import { useEffect, useState } from 'react'
import { currentId, hasGeneCard } from '../lib/expression'
import { pgddGeneUrl } from '../lib/externalLinks'
import { SPECIES } from '../lib/species'

const ID = new RegExp(SPECIES.geneId.source.replace(/^\^|\$$/g, ''), 'i')

/** Links beside a gene id: its locus page in PGDD 2.0 and its page in the partner databases. */
export default function PgddGeneBadge({ id, geneId }: { id?: string; geneId?: string }) {
  const raw = (id ?? geneId ?? '').trim()
  const own = (raw.match(ID) ?? [''])[0]
  const [now, setNow] = useState('')
  useEffect(() => {
    let live = true
    setNow('')
    if (!own && hasGeneCard(raw)) currentId(raw).then((g) => { if (live && g) setNow(g) })
    return () => { live = false }
  }, [raw, own])
  const gene = own || now
  if (!gene) return null
  const pgdd = pgddGeneUrl(gene)
  const cls = 'ml-1 inline-flex items-center rounded border px-1 font-sans text-[10px] font-semibold leading-4'
  return (
    <>
      {pgdd && <a href={pgdd} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
        className={`${cls} border-green-300 bg-green-50 text-green-800 hover:bg-green-100`}
        title={`Open ${gene} in PGDD 2.0: locus page, duplication type and synteny`}>PGDD</a>}
      {SPECIES.links.partners.map((p) => (
        <a key={p.name} href={p.url(gene)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
          className={`${cls} border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100`}
          title={`Open ${gene} in ${p.name}`}>{p.name}</a>
      ))}
    </>
  )
}

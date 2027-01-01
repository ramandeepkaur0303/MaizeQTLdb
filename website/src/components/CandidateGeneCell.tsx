import { BarChart3, ExternalLink } from 'lucide-react'
import PgddGeneBadge from './PgddGeneBadge'
import { hasGeneCard } from '../lib/expression'
import { openGene } from './ExprProfile'
import { ensemblGeneUrl, geneKind, ncbiSearchAllUrl } from '../lib/externalLinks'

const SHOWN = 3

/**
 * A record's candidate gene(s), each linked to the resource that holds it:
 * NCBI (all databases, Zea mays) for a gene symbol, Phytozome for a B73 RefGen_v5 gene model.
 * Descriptive text (a protein family, an InterPro domain) is shown unlinked.
 */
export default function CandidateGeneCell({ value }: { value?: string | null }) {
  const genes = String(value ?? '').split(/[;,]/).map((g) => g.trim()).filter(Boolean)
  if (!genes.length) return <span className="text-wheat-300" aria-label="not reported">—</span>
  return (
    <span className="inline-flex max-w-[26rem] flex-wrap items-center gap-x-2 gap-y-0.5" title={genes.join('; ')}>
      {genes.slice(0, SHOWN).map((g, i) => {
        const kind = geneKind(g)
        const url = kind === 'symbol' ? ncbiSearchAllUrl(g)
          : kind === 'model' ? (ensemblGeneUrl(g) ?? ncbiSearchAllUrl(g)) : null
        const label = g.length > 40 ? `${g.slice(0, 39)}…` : g
        const bare = g.replace(/^\((?:HC|LC)\)\s*/i, '')
        const link = url ? (
          <a href={url} target="_blank" rel="noreferrer"
             className="inline-flex items-center gap-1 underline decoration-wheat-300 underline-offset-2 hover:decoration-wheat-700"
             title={url?.includes('ncbi') ? `Search ${g} in NCBI (Zea mays)` : `Open ${g} in Phytozome`}>
            {label} <ExternalLink className="h-3 w-3 flex-shrink-0 text-wheat-400" />
          </a>
        ) : <span>{label}</span>
        return (
          <span key={i} className="inline-flex items-center gap-1">
            {link}
            {hasGeneCard(bare) && (
              <button type="button" onClick={() => openGene(bare)} className="text-wheat-500 hover:text-wheat-800"
                title={`Gene card: expression of ${bare} in 92 tissue and stage groups`} aria-label={`Expression of ${bare}`}>
                <BarChart3 className="h-3 w-3" />
              </button>
            )}
            {(kind === 'model' || hasGeneCard(bare)) && <PgddGeneBadge id={bare} />}
          </span>
        )
      })}
      {genes.length > SHOWN && <span className="text-xs text-wheat-500">+{genes.length - SHOWN} more</span>}
    </span>
  )
}

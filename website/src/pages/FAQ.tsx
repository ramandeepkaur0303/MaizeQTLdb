import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import PageHero from '../components/PageHero'
import { GLOSSARY } from '../lib/glossary'

const faqs = [
  {
    q: 'What is the difference between a QTL, a GWAS association and a meta-QTL?',
    a: `${GLOSSARY.qtl} ${GLOSSARY.mta} ${GLOSSARY.metaqtl}`,
  },
  {
    q: 'Where do the records come from?',
    a: 'From public databases and from published papers; the Credits page lists them. Every record names its own source and study.',
  },
  {
    q: 'Which genome are the positions on, and how were they converted?',
    a: 'All physical positions are on Zm-B73-REFERENCE-NAM-5.0 (B73 RefGen_v5). Positions published on earlier B73 assemblies (RefGen_v2, v3 and v4) are converted with the Ensembl Plants chain files, and the published position is kept beside the converted one.',
  },
  {
    q: 'Why do some records have no position?',
    a: 'The study gave only a genetic-map position, did not say which genome assembly it used, or the interval could not be converted without splitting. Such records are listed without a physical position; none is guessed.',
  },
  {
    q: 'How are traits classified?',
    a: 'Each record keeps the trait as the study named it and is also placed in a broader category. The Statistics page lists the categories and their record counts.',
  },
  {
    q: 'What do PVE, R² and LOD mean?',
    a: `${GLOSSARY.pve} ${GLOSSARY.lod} ${GLOSSARY.position_interval}`,
  },
  {
    q: 'How are the genes in a QTL ranked?',
    a: GLOSSARY.putative_candidate,
  },
  {
    q: 'How do I search near a position or by study?',
    a: 'Type a window such as "3:1.65 ± 0.5 Mb" in Search, use the Study box for an author, year or DOI, or click a record count on the Publications page. Each gene card opens the gene in PGDD 2.0, where its duplicates and relatives are listed.',
  },
  {
    q: 'How does MaizeQTLdb work with other databases?',
    a: 'Every maize gene has links to PGDD 2.0 (duplication, synteny and pangenome), MaizeGDB and Ensembl.',
  },
  {
    q: 'Can I contribute data or report an error?',
    a: 'Yes. Email the maintainer with the record ID, or a table of new records, and the source publication; see the Contact page.',
  },
]

export default function FAQ() {
  return (
    <div>
      <PageHero
        eyebrow="FAQ"
        title="Frequently Asked Questions"
        subtitle="Definitions, scope, curation methodology and contribution policy."
        variant="side"
      />
      <div className="space-y-2">
        {faqs.map((f, i) => (
          <Item key={i} n={i + 1} q={f.q} a={f.a} />
        ))}
      </div>
    </div>
  )
}

function Item({ n, q, a }: { n: number; q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-lg border border-wheat-200 bg-white">
      <button
        className="flex w-full items-center justify-between px-4 py-3 text-left font-medium"
        onClick={() => setOpen(!open)}
      >
        <span>{n}. {q}</span>
        <ChevronDown className={`h-4 w-4 flex-shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="border-t border-wheat-200 px-4 py-3 text-sm text-wheat-700">{a}</div>}
    </div>
  )
}

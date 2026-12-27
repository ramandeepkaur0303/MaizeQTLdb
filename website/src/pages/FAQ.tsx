import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import PageHero from '../components/PageHero'
import { GLOSSARY } from '../lib/glossary'

const faqs = [
  {
    q: 'What are "machine-extracted" records?',
    a: 'Loci read automatically from the tables and supplements of open-access papers. They enter the database only when the paper is a maize study, the row reports a trait and a plausible statistic (LOD 2.5 or more, or P of 1e-4 or less, with significant SNPs reduced to one lead SNP per 500 kb), and the locus could be placed on B73 RefGen_v5. They have not been checked by hand and are labelled "Literature (auto)" in the Source column; everything that failed these checks is kept for manual curation instead.',
  },
  {
    q: 'Which meta-QTL analyses are included?',
    a: 'Every published maize meta-QTL analysis we could find and access (kernel protein and oil, kernel quality, lodging, sudden death syndrome and others). For each one we also checked the individual QTL studies it combined: where a study had no records here, the QTL the meta-analysis published for it were added and attributed to that original study.',
  },
  {
    q: 'How are intervals sized for QTL reported only as a peak?',
    a: 'When a paper gives the peak, the R² of the QTL and the population size N, the 95% confidence interval is estimated as 530/(N·R²) cM for F2 and backcross populations (Darvasi & Soller 1997) or 163/(N·R²) cM for recombinant inbred lines (Guo et al. 2006), the method used by the Sorghum QTL Atlas, and converted to base pairs with the local cM-to-bp ratio of the Consensus 4.0 map. Records sized this way say so in the Placement column; other peak-only records are searched within 1 Mb of the peak.',
  },
  {
    q: 'How do I search near a position, by study or through synteny?',
    a: 'Type a window such as "8:1.65 ± 0.5 Mb" (or "8:1650000 within 500 kb") in Search; use the Study box for an author, year, title word or DOI, or click a record count on the Publications page; and use Synteny search to start from a gene of common bean, cowpea, Medicago, peanut, wild maize or Arabidopsis: PGDD 2.0 collinearity finds the matching maize region(s), usually two because of maize\'s whole-genome duplications, and the QTL around them.',
  },
  {
    q: 'What is the difference between a QTL, a GWAS association and a meta-QTL?',
    a: `${GLOSSARY.qtl} ${GLOSSARY.mta} ${GLOSSARY.metaqtl}`,
  },
  {
    q: 'Where do the records come from?',
    a: 'From public maize genetics resources, from loci curated out of published papers, and from published meta-QTL analyses. Every record carries its own source, and the resources are listed in full on the Credits page. Where the same QTL reaches us twice (same name and trait), it is merged rather than counted twice, and the record says so.',
  },
  {
    q: 'Which genome are the positions on, and how were they converted?',
    a: 'All positions are on B73 RefGen_v5 assembly 4 (B73 RefGen_v5), the maize genome in PGDD 2.0. QTL are placed from the a4 positions of their markers; when a QTL\'s markers have no physical position, its cM interval is interpolated on the genetic map, which is anchored to a4 through markers shared with the composite maps. Zhonghuang 13 v2 and B73 RefGen_v5 positions are converted by whole-genome alignment (minimap2), checked on SNP50K markers, of which more than 99.9% land within 100 bp of their known a4 position. The Placement column says which method placed each record, and the published position is kept in its own column.',
  },
  {
    q: 'Why do some records have no position?',
    a: 'A record is left unplaced rather than guessed when its markers have no physical position and its genetic map cannot be anchored, when a converted interval would split across chromosomes, or when the source gives no position at all. Unplaced records are still listed in Search and Downloads.',
  },
  {
    q: 'How are traits classified?',
    a: 'Each record keeps the trait as the study named it (the Parameter column) and is counted under one of 16 trait categories (e.g. kernel oil and fatty acids, nematode resistance, phenology and maturity), which are grouped into six main classes. The Statistics page lists every class and category with its record count, and Search filters on the same grouping.',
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
    q: 'How does MaizeQTLdb use PGDD 2.0?',
    a: 'Every gene card loads the gene\'s collinear blocks and microsynteny from PGDD 2.0: its paralogue from maize\'s whole-genome duplications and its orthologues in wild maize, common bean, cowpea, peanut and other genomes. MaizeQTLdb is also one of the PlantQTLome databases hosted with PGDD, and its QTL are shown on PGDD locus pages.',
  },
  {
    q: 'Some records say "machine-extracted". What does that mean?',
    a: 'They were read automatically from the locus tables of open-access papers. They carry the table they came from and are flagged until checked by hand, so treat them as leads.',
  },
  {
    q: 'Can I contribute data or report an error?',
    a: 'Yes. Email the maintainer with the record ID (or a CSV/XLSX of new records) and the source publication; see the Contact page.',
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

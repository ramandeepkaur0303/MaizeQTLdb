import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import PageHero from '../components/PageHero'

export default function About() {
  return (
    <div>
      <PageHero
        eyebrow="About"
        title="A curated QTL and GWAS database for maize"
        subtitle="MaizeQTLdb brings published maize QTL, GWAS associations and meta-QTL onto one reference genome, B73 RefGen_v5 a4, and connects each interval to its genes, their expression and their synteny in PGDD 2.0."
        image="maize-field.jpg"
        variant="side"
      />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 text-wheat-800 lg:col-span-2">
          <section>
            <h2 className="text-xl font-semibold text-wheat-900">Scope</h2>
            <p className="mt-2 text-sm leading-relaxed">
              MaizeQTLdb holds QTL from linkage mapping in biparental populations, marker–trait associations from
              genome-wide association studies (GWAS), and published meta-QTL of <em>Zea mays</em>. Records come
              from public maize genetics resources and from a curated literature catalogue; a record's own source
              is given on the record, and the full list is on the Credits page. Where the same QTL appears in more
              than one source, it is kept once.
              Candidate genes are included where the original study named one.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-wheat-900">One coordinate system</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Maize QTL have been reported on genetic maps in cM, on the older B73 RefGen_v5 assemblies and on
              Zhonghuang 13. Every record is placed on <strong>B73 RefGen_v5</strong> by the most direct route available:
              its flanking or peak markers, cM interpolation on its genetic map (anchored through the markers it
              shares with the GmComposite2003 consensus), or whole-genome alignment of B73 RefGen_v5 and ZH13 v2
              coordinates. The route is stated in each record's <em>Placement</em> column, and the published
              position is kept beside it.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-wheat-900">Trait coverage</h2>
            <p className="mt-2 text-sm">Records are grouped into 15 trait categories:</p>
            <ul className="ml-5 mt-2 list-disc space-y-1 text-sm">
              <li>Seed oil, kernel protein and amino acids, and other kernel composition (isoflavones, sugars, tocopherols, minerals)</li>
              <li>Seed size and weight, kernel appearance, and yield and its components</li>
              <li>Resistance to nematodes (maize cyst nematode, root-knot), fungi and oomycetes (<em>Phytophthora</em>, sclerotinia stem rot, sudden death syndrome), viruses, bacteria and insects</li>
              <li>Abiotic stress: drought, flooding, salinity, iron-deficiency chlorosis, cold and heat</li>
              <li>Phenology (flowering, maturity), plant morphology, physiology, and root and nodulation traits</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-wheat-900">From interval to gene</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Each interval of up to 5 Mb lists its B73 RefGen_v5 genes ranked by expression in the trait's tissues
              (JGI Plant Gene Atlas, 29 tissues), tissue preference, annotation and earlier candidate reports. Maize
              is a palaeopolyploid: two whole-genome duplications left most genes with a paralogue, so the circos
              view draws the duplicated blocks and each gene card loads the gene's collinear blocks in wild maize,
              common bean, cowpea, peanut and other legumes from PGDD 2.0.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-wheat-900">Data availability</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Every table is plain CSV on the <Link className="underline" to="/downloads">Downloads</Link> page, and
              every record names its source, so it can be checked against the original study and reused without
              this site. MaizeQTLdb is part of PlantQTLome on PGDD 2.0, alongside WheatQTLdb and the databases
              for other crops.
            </p>
          </section>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/faq" className="btn text-sm">Curation methods &amp; FAQ <ArrowRight className="h-3.5 w-3.5" /></Link>
            <Link to="/credits" className="btn text-sm">How to cite these data <ArrowRight className="h-3.5 w-3.5" /></Link>
            <Link to="/tutorial" className="btn text-sm">Tutorial <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>

        <aside className="card h-fit space-y-3 text-sm">
          <h3 className="font-semibold text-wheat-900">At a glance</h3>
          <dl className="space-y-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Record types</dt>
              <dd>QTL, GWAS associations, meta-QTL, candidate genes</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Species</dt>
              <dd><em>Zea mays</em> (maize)</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Genome reference</dt>
              <dd>B73 RefGen_v5 a4 (B73 reference genome, Zm-B73-REFERENCE-NAM-5.0 (GCF_902167145.1) genes), GCA_000004515.5</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Data format</dt>
              <dd>Plain CSV, versioned in Git</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Licence</dt>
              <dd>MIT (code) · see <Link className="underline" to="/credits">Credits</Link> for data attribution</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-wheat-600">Companion resource</dt>
              <dd><a className="underline" href="https://chibba.agtec.uga.edu/" target="_blank" rel="noreferrer">PGDD 2.0</a>: synteny and gene duplication; every maize gene here links to its PGDD locus page</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}

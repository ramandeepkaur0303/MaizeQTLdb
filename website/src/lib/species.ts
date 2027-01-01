/**
 * Everything that differs between the species databases built on this framework.
 * The rest of the site reads these constants; a new species is a new copy of this file plus its data.
 *
 * Written by PlantQTLome_shared/parity/port_site.py from species/maize.json - edit that, not this.
 */
export const SPECIES = {
  id: "maize",
  db: "MaizeQTLdb",
  dbAccent: ["Maize", "QTL", "db"] as [string, string, string],
  version: "v1.0",
  tagline: "Curated maize QTL",
  latin: "Zea mays",
  common: "maize",
  commonPlural: "maize",
  /** Organ the trait-tissue rules call the harvested product. */
  seedOrgan: "kernel",
  assembly: {
    "short": "B73 RefGen_v5",
    "long": "B73 reference genome, Zm-B73-REFERENCE-NAM-5.0 (GCF_902167145.1)",
    "url": "https://www.maizegdb.org/genome/assembly/Zm-B73-REFERENCE-NAM-5.0"
  },
  chromosomes: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
  /** Pseudomolecule lengths (bp), from the assembly's NCBI sequence report. */
  lengths: {
    "1": 308452471,
    "2": 243675191,
    "3": 238017767,
    "4": 250330460,
    "5": 226353449,
    "6": 181357234,
    "7": 185808916,
    "8": 182411202,
    "9": 163004744,
    "10": 152435371
  } as Record<string, number>,
  centromeres: {

  } as Record<string, number>,
  centromereNote: "",
  subgenomes: [] as string[],
  traitCategories: [
    'Fungal resistance',
    'Bacterial resistance',
    'Viral resistance',
    'Nematode resistance',
    'Insect resistance',
    'Parasitic plant resistance',
    'Drought tolerance',
    'Heat tolerance',
    'Cold tolerance',
    'Salt tolerance',
    'Waterlogging tolerance',
    'Nutrient use efficiency',
    'Lodging resistance',
    'Herbicide tolerance',
    'Yield',
    'Grain and seed morphology',
    'Grain quality and composition',
    'Phenology and maturity',
    'Plant morphology',
    'Root traits',
    'Physiology',
    'Reproductive biology',
    'Other',
  ] as const,
  traitColors: {
    "Fungal resistance": "#b02418",
    "Bacterial resistance": "#d4572a",
    "Viral resistance": "#8c2155",
    "Nematode resistance": "#a8336a",
    "Insect resistance": "#c2185b",
    "Parasitic plant resistance": "#7a1f3d",
    "Drought tolerance": "#1f6f8b",
    "Heat tolerance": "#e07b39",
    "Cold tolerance": "#4a90c2",
    "Salt tolerance": "#2a5c8a",
    "Waterlogging tolerance": "#1a7f8e",
    "Nutrient use efficiency": "#5c5ca8",
    "Lodging resistance": "#6b4fa0",
    "Herbicide tolerance": "#8e6fc4",
    "Yield": "#2e7d32",
    "Grain and seed morphology": "#c9973f",
    "Grain quality and composition": "#a16207",
    "Phenology and maturity": "#0f9178",
    "Plant morphology": "#a05a2c",
    "Root traits": "#5d4037",
    "Physiology": "#00796b",
    "Reproductive biology": "#9c6b1f",
    "Other": "#9aa0a6",
  } as Record<string, string>,
  traitClasses: {
    'Biotic stress': ['Fungal resistance', 'Bacterial resistance', 'Viral resistance', 'Nematode resistance', 'Insect resistance', 'Parasitic plant resistance'],
    'Abiotic stress': ['Drought tolerance', 'Heat tolerance', 'Cold tolerance', 'Salt tolerance', 'Waterlogging tolerance', 'Nutrient use efficiency', 'Lodging resistance', 'Herbicide tolerance'],
    'Yield and its components': ['Yield', 'Grain and seed morphology'],
    'Quality': ['Grain quality and composition'],
    'Development': ['Phenology and maturity', 'Plant morphology', 'Root traits', 'Physiology', 'Reproductive biology'],
    'Other': ['Other'],
  } as Record<string, string[]>,
  traitTissue: {
    "Yield": "grain",
    "Grain size and weight": "grain",
    "Grain composition and quality": "grain",
    "Plant morphology": "shoot",
    "Phenology and flowering": "shoot",
    "Root architecture": "root",
    "Fungal disease resistance": "leaf",
    "Viral and bacterial resistance": "leaf",
    "Insect and nematode resistance": "leaf",
    "Abiotic stress tolerance": "leaf",
    "Physiology": "leaf",
    "Other": "leaf"
  } as Record<string, string>,
  /** Gene models of the reference annotation. */
  geneId: /^Zm00001eb\d{6}$/,
  pgdd: {
    /** Genomes offered in synteny search, each with an example gene that has a match. */
    syntenyGenomes: [["Sbic", "Sorghum", "Sbi_BTx623_01G000010"], ["Osat", "Rice", "Os01g0753100"], ["Sita", "Foxtail millet", "Seita.1G234400.1"], ["Bdis", "Brachypodium distachyon", "Bradi1g21490.1"], ["Triae", "Wheat", "TraesCS1A02G356800.1"]] as [string, string, string][],
    /** True when the gene pairs are tables on this site (public/data/synteny) instead of live PGDD queries. */
    pairTables: true,
    url: 'https://chibba.agtec.uga.edu',
    code: "ZmayB735",
    /** PGDD 2.0 locus id of a gene of the reference annotation. */
    locus: (gene: string) => `ZmayB735_${gene}_T001`,
    partners: [
      ["Sbic", "sorghum"],
      ["Osat", "rice"],
      ["Horvu", "barley"],
      ["Bdis", "Brachypodium distachyon"],
      ["Sita", "foxtail millet"],
    ] as [string, string][],
    pangenome: "Zea_mays",
    selfPlot: true,
    /** False while PGDD holds no collinear blocks for this genome; the synteny page says so. */
    hasBlocks: false,
  },
  links: {
    gene: (g: string) => `https://www.maizegdb.org/gene_center/gene/${g}`,
    geneLabel: 'MaizeGDB',
    genomeBrowser: 'https://plants.ensembl.org/Zea_mays/Info/Index',
    /** Other databases that hold a page for a gene of the reference annotation; shown beside every gene id. */
    partners: [
      { name: 'MaizeGDB', url: (g: string) => `https://www.maizegdb.org/gene_center/gene/${g}` },
      { name: 'Ensembl', url: (g: string) => `https://plants.ensembl.org/Zea_mays/Gene/Summary?g=${g}` },
    ] as { name: string; url: (g: string) => string }[],
    community: [
      { name: 'MaizeGDB', url: 'https://www.maizegdb.org/' },
      { name: 'MaizeMine', url: 'https://maizemine.rnet.missouri.edu/maizemine/' },
      { name: 'Ensembl Plants: maize', url: 'https://plants.ensembl.org/Zea_mays/Info/Index' },
      { name: 'Gramene', url: 'https://www.gramene.org/' },
      { name: 'GWAS Atlas', url: 'https://ngdc.cncb.ac.cn/gwas/' },
    ],
  },
  contactEmail: '',
} as const

export type SpeciesTraitCategory = (typeof SPECIES.traitCategories)[number]

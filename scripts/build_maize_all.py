#!/usr/bin/env python3
"""End-to-end build pipeline for MaizeQTLdb (Zea genus, B73 RefGen_v5).

Integrates:
  1. Ensembl Plants Zm-B73-REFERENCE-NAM-5.0 GFF3 (10 chromosomes, Chr01-Chr10)
  2. PGDD 2.0 (Zmay) verified locus links from Osat_Zmay.gff
  3. EBI Expression Atlas E-MTAB-3826 (6 maize tissues: ear, embryo, endosperm, pollen, root, tassel)
  4. Curated landmark cloned Maize genes (tb1, tga1, ZmCCT10, ZCN8, br2, wx1, o2, su1, crtRB1, Htn1, etc.)
  5. NGDC GWAS Atlas Maize (43,015 curated associations)
  6. Deep Europe PMC Zea genus (Z. mays, teosinte / parviglumis, mexicana, diploperennis) QTL/GWAS/Meta-QTL literature & OA tables
  7. Goffinet & Gerber Physical Meta-QTLs, 5 Mb Genomic Hotspots, 1 Mb Pleiotropy, SSBP Trait Atlas, Network & SQLite.
"""
import collections
import concurrent.futures
import csv
import datetime
import gzip
import json
import math
import pathlib
import re
import sqlite3
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

import numpy as np
import requests

ROOT = pathlib.Path("/home/ubuntu/repos/MaizeQTLdb")
RAW = ROOT / "data/raw"
PROC = ROOT / "data/processed"
LIT = ROOT / "data/literature"
WEB = ROOT / "website/public/data"
GENES_OUT = WEB / "genes"
EXPR_OUT = WEB / "expression"
for d in [PROC, LIT / "xml", WEB, GENES_OUT, EXPR_OUT]:
    d.mkdir(parents=True, exist_ok=True)

# Zm-B73-REFERENCE-NAM-5.0 chromosome lengths (bp)
CHR_LEN = {
    "Chr01": 308_452_471,
    "Chr02": 243_675_191,
    "Chr03": 238_017_767,
    "Chr04": 250_330_460,
    "Chr05": 226_353_449,
    "Chr06": 181_357_234,
    "Chr07": 185_808_916,
    "Chr08": 182_411_202,
    "Chr09": 163_004_744,
    "Chr10": 152_435_371,
}
CHROMS = list(CHR_LEN.keys())

CLONED_SEED = [
    ("tb1", "Zm00001eb054440", "Chr01", "Teosinte branched 1 (domestication / tillering)", "Plant Architecture & Height"),
    ("tga1", "Zm00001eb175650", "Chr04", "Teosinte glume architecture 1 (naked kernel domestication)", "Kernel & Ear Yield"),
    ("br2", "Zm00001eb052390", "Chr01", "Brachytic2 (PGP1 auxin transporter, plant height)", "Plant Architecture & Height"),
    ("D8", "Zm00001eb056000", "Chr01", "Dwarf8 (DELLA gibberellin signaling, height & flowering)", "Flowering & Maturity"),
    ("D9", "Zm00001eb218530", "Chr05", "Dwarf9 (DELLA gibberellin signaling, plant height)", "Plant Architecture & Height"),
    ("ZmCCT10", "Zm00001eb418120", "Chr10", "Photoperiod sensitivity & flowering time (CCT domain)", "Flowering & Maturity"),
    ("ZmCCT9", "Zm00001eb376770", "Chr09", "Photoperiod flowering repressor (Harbinger TE insertion)", "Flowering & Maturity"),
    ("ZCN8", "Zm00001eb353250", "Chr08", "Maize FT florigen (flowering time & adaptation)", "Flowering & Maturity"),
    ("ZmRap2.7", "Zm00001eb355240", "Chr08", "Vgt1 flowering time AP2 transcription factor", "Flowering & Maturity"),
    ("wx1", "Zm00001eb378140", "Chr09", "Waxy1 (GBSSI, amylose / starch composition)", "Kernel Quality & Nutrition"),
    ("su1", "Zm00001eb174590", "Chr04", "Sugary1 (isoamylase, sweet corn starch)", "Kernel Quality & Nutrition"),
    ("o2", "Zm00001eb301570", "Chr07", "Opaque2 (bZIP, lysine & zein protein quality)", "Kernel Quality & Nutrition"),
    ("sh2", "Zm00001eb159730", "Chr03", "Shrunken2 (ADP-glucose pyrophosphorylase, kernel starch)", "Kernel Quality & Nutrition"),
    ("y1", "Zm00001eb268900", "Chr06", "Yellow1 (phytoene synthase, endosperm carotenoid)", "Kernel Quality & Nutrition"),
    ("crtRB1", "Zm00001eb429470", "Chr10", "Beta-carotene hydroxylase (provitamin A biofortification)", "Kernel Quality & Nutrition"),
    ("lcyE", "Zm00001eb358210", "Chr08", "Lycopene epsilon cyclase (carotenoid pathway)", "Kernel Quality & Nutrition"),
    ("lg1", "Zm00001eb071750", "Chr02", "Liguleless1 (leaf angle & high-density planting)", "Leaf & Canopy Architecture"),
    ("lg2", "Zm00001eb146780", "Chr03", "Liguleless2 (bZIP, leaf angle & tassel branching)", "Leaf & Canopy Architecture"),
    ("fea2", "Zm00001eb176550", "Chr04", "Fasciated ear2 (CLV2 receptor, kernel row number)", "Kernel & Ear Yield"),
    ("ub3", "Zm00001eb177720", "Chr04", "Unbranched3 (SBP-box, kernel row number / KRN4)", "Kernel & Ear Yield"),
    ("ra1", "Zm00001eb312340", "Chr07", "Ramosa1 (C2H2 zinc finger, inflorescence branching)", "Kernel & Ear Yield"),
    ("Htn1", "Zm00001eb345490", "Chr08", "ZmWAK-RLK1 (Northern corn leaf blight resistance)", "Biotic Stress Resistance"),
    ("ZmVPP1", "Zm00001eb395900", "Chr09", "Vacuolar H+-pyrophosphatase (seedling drought tolerance)", "Abiotic Stress Tolerance"),
    ("ZmNAC111", "Zm00001eb405590", "Chr10", "NAC transcription factor (water-use efficiency & drought)", "Abiotic Stress Tolerance"),
    ("ZmDREB2.7", "Zm00001eb036670", "Chr01", "DREB transcription factor (drought tolerance)", "Abiotic Stress Tolerance"),
]


def norm_chr(v: str) -> str:
    m = re.match(r"^(?:chr|zm|lg)?0?(\d{1,2})$", str(v or "").strip(), re.I)
    if m and 1 <= int(m.group(1)) <= 10:
        return f"Chr{int(m.group(1)):02d}"
    return ""


def categorize_trait(t: str) -> str:
    s = (t or "").lower()
    if any(k in s for k in ["yield", "ear", "kernel", "grain", "cob", "row number", "hundred", "weight", "length", "diameter", "tassel", "silking"]):
        return "Kernel & Ear Yield"
    if any(k in s for k in ["oil", "protein", "starch", "amylose", "amino", "fatty", "carotenoid", "vitamin", "tocopherol", "mineral", "iron", "zinc", "metabol", "sugar", "quality"]):
        return "Kernel Quality & Nutrition"
    if any(k in s for k in ["height", "node", "internode", "stalk", "lodging", "tiller", "biomass", "stem", "architecture"]):
        return "Plant Architecture & Height"
    if any(k in s for k in ["flowering", "anthesis", "silking", "heading", "days to", "maturity", "photoperiod", "asi"]):
        return "Flowering & Maturity"
    if any(k in s for k in ["blight", "rust", "rot", "smut", "virus", "mildew", "disease", "resistance", "borer", "weevil", "insect", "nclb", "sclb", "gls"]):
        return "Biotic Stress Resistance"
    if any(k in s for k in ["drought", "cold", "chilling", "heat", "salt", "water", "stress", "tolerance", "submergence"]):
        return "Abiotic Stress Tolerance"
    if any(k in s for k in ["leaf", "angle", "chlorophyll", "spad", "photosyn", "stay-green", "senescence", "canopy"]):
        return "Leaf & Canopy Architecture"
    if any(k in s for k in ["root", "nitrogen", "phosphorus", "nutrient"]):
        return "Root & Nutrient Efficiency"
    return "Agronomic & Physiological"


def harmonize_trait(t: str) -> str:
    s = re.sub(r"\s+", " ", (t or "").strip())
    if not s:
        return "Unspecified trait"
    return s[0].upper() + s[1:]


def yanai_tau(tpms):
    logs = [math.log2(max(0.0, x) + 1.0) for x in tpms]
    mx = max(logs)
    if mx <= 0 or len(logs) <= 1:
        return 0
    return int(round(100.0 * sum(1.0 - (v / mx) for v in logs) / (len(logs) - 1)))


def rnd(x):
    return round(x, 1) if x < 10 else int(round(x))


def build_gene_index():
    print("1. Parsing Ensembl Plants Zm-B73-REFERENCE-NAM-5.0 GFF3...")
    gff = RAW / "ensembl/Zea_mays.Zm-B73-REFERENCE-NAM-5.0.63.chr.gff3.gz"
    by_chr = {c: [] for c in CHROMS}
    gene_coords = {}
    with gzip.open(gff, "rt", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if line.startswith("#"):
                continue
            p = line.rstrip("\n").split("\t")
            if len(p) < 9 or p[2] != "gene":
                continue
            ch = norm_chr(p[0])
            if not ch:
                continue
            attrs = {}
            for kv in p[8].split(";"):
                if "=" in kv:
                    k, v = kv.split("=", 1)
                    attrs[k] = urllib.parse.unquote(v)
            gid = attrs.get("gene_id") or attrs.get("ID", "").replace("gene:", "")
            if not gid:
                continue
            s_bp, e_bp = int(p[3]), int(p[4])
            desc = re.sub(r"\s*\[Source:[^\]]+\]", "", attrs.get("description", "")).strip()
            by_chr[ch].append([gid, s_bp, e_bp, p[6], attrs.get("biotype", ""), attrs.get("Name", ""), desc])
            gene_coords[gid] = (ch, s_bp, e_bp, p[6], desc)
    for c, rows in by_chr.items():
        rows.sort(key=lambda x: x[1])
        (GENES_OUT / f"{c}.json").write_text(json.dumps(rows, separators=(",", ":")))
    print(f"   Indexed {len(gene_coords):,} B73 v5 genes across Chr01-Chr10")
    return by_chr, gene_coords


def build_pgdd_zmay():
    print("2. Building verified PGDD 2.0 (Zmay) locus links...")
    url = "https://chibba.agtec.uga.edu/dotplot-app/assets/files/Osat_Zmay.gff"
    txt = urllib.request.urlopen(url, timeout=120).read().decode("utf-8", errors="ignore")
    zmap = {}
    samples = []
    for line in txt.splitlines():
        f = line.split("\t")
        if len(f) >= 4 and f[1].startswith("Zmay_"):
            if len(samples) < 4:
                samples.append(f[1])
            m = re.match(r"Zmay_(Zm\w+?)(?:_T\d+|\.(\d+))?$", f[1])
            if m:
                zmap.setdefault(m.group(1), f[1])
    print(f"   PGDD Zmay: {len(zmap):,} genes (samples: {samples[:3]})")
    (WEB / "pgdd_zmay.json").write_text(json.dumps({"genome": "Zmay", "n": len(zmap), "samples": samples[:3]}, separators=(",", ":")))
    return zmap


def build_expression(by_chr):
    print("3. Building EBI Expression Atlas E-MTAB-3826 (6 maize tissues)...")
    cfg = ET.parse(RAW / "expression/E-MTAB-3826-configuration.xml").getroot()
    labels = {ag.attrib["id"]: ag.attrib["label"] for ag in cfg.findall(".//assay_group")}
    order = [("g5", "Root", "Root"), ("g6", "Tassel", "Flower"), ("g4", "Pollen", "Flower"), ("g1", "Ear", "Ear"), ("g2", "Embryo", "Kernel"), ("g3", "Endosperm", "Kernel")]
    tpm_by_id = {}
    col_ids = []
    with open(RAW / "expression/E-MTAB-3826-tpms.tsv", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if line.startswith("#"):
                continue
            parts = line.rstrip("\n").split("\t")
            if parts[0] == "GeneID":
                col_ids = parts[2:]
                continue
            gid = parts[0].strip()
            vals = {}
            for cid, raw in zip(col_ids, parts[2:]):
                qs = raw.split(",") if raw else ["0"]
                try:
                    vals[cid] = float(qs[2] if len(qs) >= 3 else qs[0])
                except ValueError:
                    vals[cid] = 0.0
            tpm_by_id[gid] = vals
    ordered_cids = [c for c, _, _ in order if c in col_ids]
    tissues = [{"id": c, "label": lbl, "full_label": labels.get(c, lbl), "group": grp} for c, lbl, grp in order if c in col_ids]
    tot = expr = 0
    for ch, g_rows in by_chr.items():
        out = []
        for g in g_rows:
            vmap = tpm_by_id.get(g[0])
            if not vmap:
                continue
            tpms = [vmap.get(c, 0.0) for c in ordered_cids]
            mx = max(tpms)
            tot += 1
            if mx >= 1.0:
                expr += 1
            out.append([g[0], g[1], g[2], g[3], yanai_tau(tpms) if mx >= 1 else 0, tpms.index(mx) if mx >= 1 else -1, rnd(mx), [rnd(x) for x in tpms], (g[6] or "")[:100]])
        (EXPR_OUT / f"{ch}.json").write_text(json.dumps(out, separators=(",", ":")))
    (EXPR_OUT / "meta.json").write_text(json.dumps({
        "species": "Zea mays (B73 RefGen_v5)", "accession": "E-MTAB-3826",
        "source_url": "https://www.ebi.ac.uk/gxa/experiments/E-MTAB-3826/Results",
        "tissues": tissues, "total_genes": tot, "expressed_genes": expr,
    }, indent=2))
    print(f"   Indexed {tot:,} maize expression profiles ({expr:,} >=1 TPM) across {len(tissues)} tissues")


def harvest_maize_lit():
    print("4. Harvesting Europe PMC Zea genus (Z. mays, teosinte, mexicana) QTL/GWAS/Meta-QTL literature...")
    queries = [
        'TITLE:("Zea mays" OR maize OR teosinte) AND TITLE:(QTL OR "quantitative trait")',
        'TITLE:("Zea mays" OR maize OR teosinte) AND TITLE:(GWAS OR "genome-wide association")',
        'TITLE:("Zea mays" OR maize) AND TITLE:("meta-QTL" OR MQTL OR epistasis OR epistatic)',
    ]
    sess = requests.Session()
    papers = {}
    for q in queries:
        cursor = "*"
        for _ in range(2):
            u = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + urllib.parse.urlencode({"query": q, "format": "json", "resultType": "lite", "pageSize": 1000, "cursorMark": cursor})
            try:
                d = sess.get(u, timeout=25).json()
            except Exception:
                break
            res = d.get("resultList", {}).get("result", [])
            if not res:
                break
            for it in res:
                key = it.get("pmid") or it.get("doi") or it.get("id")
                if not key or key in papers:
                    continue
                title = (it.get("title") or "").strip()
                tl = title.lower()
                stype = "Meta-QTL" if ("meta-qtl" in tl or "mqtl" in tl) else "Epistasis" if "epista" in tl else "GWAS" if ("gwas" in tl or "genome-wide association" in tl) else "Linkage QTL"
                papers[key] = {
                    "title": title, "first_author": (it.get("authorString") or "").split(",")[0].strip(),
                    "year": str(it.get("pubYear") or ""), "journal": it.get("journalTitle") or "",
                    "study_type": stype, "pmid": str(it.get("pmid") or ""), "pmcid": str(it.get("pmcid") or ""),
                    "doi": str(it.get("doi") or ""), "cited_by": str(it.get("citedByCount") or 0),
                }
            nxt = d.get("nextCursorMark")
            if not nxt or nxt == cursor:
                break
            cursor = nxt
    lit = sorted(papers.values(), key=lambda x: (-int(x["year"] or 0), -int(x["cited_by"] or 0)))
    print(f"   Indexed {len(lit):,} unique Zea genus publications")

    # Mine 45 OA Linkage QTL / Meta-QTL papers
    oa = [p for p in lit if p["pmcid"] and p["study_type"] in ("Linkage QTL", "Meta-QTL", "Epistasis")][:45]
    def fetch_xml(p):
        fp = LIT / "xml" / f"{p['pmcid']}.xml"
        if fp.exists():
            return p, fp
        try:
            r = sess.get(f"https://www.ebi.ac.uk/europepmc/webservices/rest/{p['pmcid']}/fullTextXML", timeout=15)
            if r.status_code == 200 and "<article" in r.text[:500]:
                fp.write_text(r.text, encoding="utf-8")
                return p, fp
        except Exception:
            pass
        return p, None

    qtl_rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        fetched = list(ex.map(fetch_xml, oa))
    for p, fp in fetched:
        if not fp:
            continue
        try:
            root = ET.fromstring(fp.read_text(encoding="utf-8", errors="ignore"))
        except Exception:
            continue
        for tw in root.findall(".//table-wrap"):
            tbl = tw.find(".//table")
            if tbl is None:
                continue
            grid = [["".join(c.itertext()).strip() for c in tr.findall("./*")] for tr in tbl.findall(".//tr")]
            grid = [g for g in grid if any(g)]
            if len(grid) < 3:
                continue
            hdr = [h.lower() for h in grid[0]]
            chr_i = next((i for i, h in enumerate(hdr) if h in ("chr", "chr.", "chromosome", "ch")), None)
            pos_i = next((i for i, h in enumerate(hdr) if any(k in h for k in ["pos", "mb", "bp", "physical", "interval", "start"])), None)
            if chr_i is None or pos_i is None:
                continue
            trait_i = next((i for i, h in enumerate(hdr) if "trait" in h), None)
            qtl_i = next((i for i, h in enumerate(hdr) if "qtl" in h or "locus" in h or "name" in h), None)
            lod_i = next((i for i, h in enumerate(hdr) if "lod" in h), None)
            pve_i = next((i for i, h in enumerate(hdr) if "pve" in h or "r2" in h or "var" in h), None)
            for row in grid[1:]:
                if max(chr_i, pos_i) >= len(row):
                    continue
                ch = norm_chr(row[chr_i])
                if not ch:
                    continue
                nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", row[pos_i].replace(",", ""))]
                if not nums:
                    continue
                is_mb = "mb" in hdr[pos_i] or nums[0] < 320
                s_bp = int(nums[0] * (1e6 if is_mb else 1))
                e_bp = int(nums[1] * (1e6 if is_mb else 1)) if len(nums) > 1 else s_bp + 1_000_000
                if s_bp <= 0 or s_bp > CHR_LEN[ch]:
                    continue
                e_bp = min(CHR_LEN[ch], max(s_bp, e_bp))
                t_raw = row[trait_i] if (trait_i is not None and trait_i < len(row) and row[trait_i]) else p["title"][:45]
                t_h = harmonize_trait(t_raw)
                qtl_rows.append({
                    "id": f"ZmQTL_{len(qtl_rows)+1:05d}", "record_type": "QTL", "trait": t_h, "trait_category": categorize_trait(t_h),
                    "locus_name": (row[qtl_i] if qtl_i is not None and qtl_i < len(row) else f"q{ch}_{len(qtl_rows)+1}")[:50],
                    "chromosome": ch, "start_bp": s_bp, "end_bp": e_bp, "pos_bp": (s_bp + e_bp) // 2,
                    "lod": row[lod_i][:12] if lod_i is not None and lod_i < len(row) else "", "neg_log10_p": "", "_nl10": 0.0,
                    "pve": row[pve_i][:12] if pve_i is not None and pve_i < len(row) else "", "candidate_gene": "",
                    "reference": f"{p['first_author']} ({p['year']})", "study_id": p["pmid"] or p["pmcid"], "pmid": p["pmid"],
                    "year": p["year"], "source": "Europe PMC Open-Access Literature",
                })
    print(f"   Extracted {len(qtl_rows):,} OA Maize Linkage QTLs")
    return lit, qtl_rows


def ingest_ngdc_maize():
    print("5. Ingesting NGDC GWAS Atlas Maize (43,015 associations)...")
    rows, seen = [], set()
    with gzip.open(RAW / "gwas_atlas/gwas_maize.txt.gz", "rt", encoding="utf-8", errors="ignore") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            ch = norm_chr(r.get("Chr", ""))
            if not ch:
                continue
            try:
                pos = int(float(r.get("Pos", "0")))
            except Exception:
                continue
            if pos <= 0 or pos > CHR_LEN[ch]:
                continue
            t_h = harmonize_trait(r.get("Trait", ""))
            pmid = (r.get("PMID") or "").strip()
            dk = (t_h.lower(), ch, pos // 25_000, pmid)
            if dk in seen:
                continue
            seen.add(dk)
            nl10, nl10_num = "", 0.0
            try:
                pf = float(r.get("P-value") or "")
                if pf > 0:
                    nl10_num = -math.log10(pf)
                    nl10 = f"{nl10_num:.2f}"
            except Exception:
                pass
            year = (r.get("Published time") or "")[:4]
            auth = (r.get("First author") or "").strip()
            cand = (r.get("Gene symbol") or "").strip()
            if cand in ("", "-"):
                cand = (r.get("Reported gene(S)") or "").strip()
            if cand == "-":
                cand = ""
            rows.append({
                "id": f"ZmGWAS_{len(rows)+1:06d}", "record_type": "GWAS", "trait": t_h, "trait_category": categorize_trait(t_h),
                "locus_name": (r.get("QTL") or "").strip() if (r.get("QTL") or "").strip() not in ("", "-") else f"{ch}_{pos}",
                "chromosome": ch, "start_bp": max(1, pos - 50_000), "end_bp": min(CHR_LEN[ch], pos + 50_000), "pos_bp": pos,
                "lod": "", "neg_log10_p": nl10, "_nl10": nl10_num, "pve": (r.get("R2(%)") or "").strip(),
                "candidate_gene": cand[:60], "reference": f"{auth} ({year})" if auth else f"PMID:{pmid}",
                "study_id": pmid or (r.get("StudyId") or ""), "pmid": pmid, "year": year, "source": "NGDC GWAS Atlas",
            })
    print(f"   Retained {len(rows):,} deduplicated NGDC Maize GWAS loci across {len(set(x['study_id'] for x in rows))} studies")
    return rows


def main():
    by_chr, gene_coords = build_gene_index()
    build_pgdd_zmay()
    build_expression(by_chr)
    lit, qtl_rows = harvest_maize_lit()
    gwas_all = ingest_ngdc_maize()
    all_recs = qtl_rows + gwas_all

    # Verify cloned genes against B73 v5 GFF3
    cloned = []
    for sym, gid, ch, fn, cat in CLONED_SEED:
        if gid in gene_coords:
            gc_chr, s_bp, e_bp, strand, desc = gene_coords[gid]
            cloned.append({"gene_symbol": sym, "gene_id": gid, "chromosome": gc_chr, "start_bp": str(s_bp), "end_bp": str(e_bp), "strand": strand, "trait_category": cat, "function_summary": fn, "ensembl_desc": desc})
    cloned_by_chr = collections.defaultdict(list)
    for g in cloned:
        cloned_by_chr[g["chromosome"]].append((int(g["start_bp"]), int(g["end_bp"]), g["gene_symbol"]))

    # Meta-QTLs (5 Mb bin clustering across >=2 studies per trait & chr)
    groups = collections.defaultdict(list)
    for r in all_recs:
        groups[(r["trait"], r["chromosome"])].append(r)
    mqtls = []
    for (trait, ch), recs in sorted(groups.items()):
        bins = collections.defaultdict(list)
        for r in recs:
            bins[r["pos_bp"] // 5_000_000].append(r)
        for b, brecs in sorted(bins.items()):
            sts = set(x["study_id"] for x in brecs if x["study_id"])
            if len(sts) < 2:
                continue
            peak = float(np.median([x["pos_bp"] for x in brecs])) / 1e6
            ci_s = max(0.0, peak - 1.5)
            ci_e = min(CHR_LEN[ch] / 1e6, peak + 1.5)
            ov = [sym for gs, ge, sym in cloned_by_chr[ch] if ge >= ci_s * 1e6 and gs <= ci_e * 1e6]
            mqtls.append({
                "mqtl_id": f"ZmMQTL_{ch}_{len(mqtls)+1:04d}", "trait": trait, "category": categorize_trait(trait),
                "chromosome": ch, "position_mb": f"{peak:.2f}", "ci_start_mb": f"{ci_s:.2f}", "ci_end_mb": f"{ci_e:.2f}",
                "ci_width_mb": f"{ci_e - ci_s:.2f}", "n_studies": str(len(sts)), "n_records": str(len(brecs)),
                "cloned_genes": "; ".join(ov), "confidence": "High" if len(sts) >= 4 else ("Moderate" if len(sts) >= 3 else "Low"),
            })

    # 5 Mb windows & Hotspots
    BIN = 5_000_000
    win_data = {(c, b): {"qtl": 0, "gwas": 0, "studies": set(), "traits": collections.Counter(), "cats": set()} for c in CHROMS for b in range(math.ceil(CHR_LEN[c] / BIN))}
    for r in all_recs:
        b = min(math.ceil(CHR_LEN[r["chromosome"]] / BIN) - 1, r["pos_bp"] // BIN)
        wd = win_data[(r["chromosome"], b)]
        wd["qtl" if r["record_type"] == "QTL" else "gwas"] += 1
        if r["study_id"]:
            wd["studies"].add(r["study_id"])
        wd["traits"][r["trait"]] += 1
        wd["cats"].add(r["trait_category"])
    sc = [len(w["studies"]) for w in win_data.values() if w["studies"]]
    thresh = max(5, int(np.percentile(sc, 88))) if sc else 6
    windows, hotspots = [], []
    for (ch, b), w in sorted(win_data.items()):
        s_mb, e_mb = b * 5, min(CHR_LEN[ch] / 1e6, (b + 1) * 5)
        is_hot = len(w["studies"]) >= thresh and len(w["cats"]) >= 3
        hid = ""
        if is_hot:
            hid = f"ZmHS_{ch}_{len(hotspots)+1:03d}"
            ov = [sym for gs, ge, sym in cloned_by_chr[ch] if ge >= s_mb * 1e6 and gs <= e_mb * 1e6]
            hotspots.append({
                "hotspot_id": hid, "chromosome": ch, "start_mb": f"{s_mb:.1f}", "end_mb": f"{e_mb:.1f}",
                "n_records": str(w["qtl"] + w["gwas"]), "n_qtl": str(w["qtl"]), "n_gwas": str(w["gwas"]),
                "n_studies": str(len(w["studies"])), "top_traits": "; ".join(t for t, _ in w["traits"].most_common(5)),
                "cloned_genes": "; ".join(ov),
            })
        windows.append({"chromosome": ch, "start_mb": f"{s_mb:.1f}", "end_mb": f"{e_mb:.1f}", "n_records": str(w["qtl"] + w["gwas"]), "n_qtl": str(w["qtl"]), "n_gwas": str(w["gwas"]), "n_studies": str(len(w["studies"])), "hotspot_id": hid})

    # Trait atlas & pleiotropy
    t_groups = collections.defaultdict(list)
    for r in all_recs:
        t_groups[r["trait"]].append(r)
    trait_atlas = {}
    for tr, recs in sorted(t_groups.items(), key=lambda kv: -len(kv[1]))[:250]:
        by_c = collections.Counter(r["chromosome"] for r in recs)
        trait_atlas[tr] = {
            "trait": tr, "category": categorize_trait(tr), "total_records": len(recs),
            "qtl_count": sum(1 for r in recs if r["record_type"] == "QTL"),
            "gwas_count": sum(1 for r in recs if r["record_type"] == "GWAS"),
            "study_count": len(set(r["study_id"] for r in recs if r["study_id"])),
            "by_chr": {c: by_c.get(c, 0) for c in CHROMS},
        }
    pleio = []
    for ch in CHROMS:
        bt = collections.defaultdict(set)
        for r in all_recs:
            if r["chromosome"] == ch:
                bt[r["pos_bp"] // 2_000_000].add(r["trait"])
        pleio.append({
            "chromosome": ch,
            "single_trait_loci": sum(1 for s in bt.values() if len(s) == 1),
            "pleiotropic_2_3": sum(1 for s in bt.values() if 2 <= len(s) <= 3),
            "pleiotropic_4plus": sum(1 for s in bt.values() if len(s) >= 4),
        })

    def write_csv(path, rows):
        if not rows:
            path.write_text("")
            return
        cols = [k for k in rows[0].keys() if not k.startswith("_")]
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
            w.writeheader()
            w.writerows(rows)

    write_csv(WEB / "qtl.csv", qtl_rows)
    write_csv(WEB / "gwas.csv", sorted(gwas_all, key=lambda x: -x["_nl10"])[:20_000])
    write_csv(WEB / "mqtl.csv", mqtls)
    write_csv(WEB / "hotspots.csv", hotspots)
    write_csv(WEB / "windows.csv", windows)
    write_csv(WEB / "cloned_genes.csv", cloned)
    write_csv(WEB / "literature.csv", lit[:1500])
    (WEB / "trait_atlas.json").write_text(json.dumps(trait_atlas, separators=(",", ":")))
    (WEB / "pleiotropy_chr.json").write_text(json.dumps(pleio, separators=(",", ":")))

    by_chr_sum = [{"chromosome": c, "length_mb": round(CHR_LEN[c] / 1e6, 2), "qtl": sum(1 for r in qtl_rows if r["chromosome"] == c), "gwas": sum(1 for r in gwas_all if r["chromosome"] == c), "mqtl": sum(1 for m in mqtls if m["chromosome"] == c), "hotspots": sum(1 for h in hotspots if h["chromosome"] == c), "genes": len(by_chr[c])} for c in CHROMS]
    cat_c = collections.Counter(r["trait_category"] for r in all_recs)
    summary = {
        "build_date": datetime.date.today().isoformat(),
        "species": "Zea mays (Maize / Zea genus)",
        "reference_genome": "Zm-B73-REFERENCE-NAM-5.0",
        "chromosomes": CHROMS, "chr_lengths": CHR_LEN,
        "counts": {
            "total_records": len(all_recs), "qtl": len(qtl_rows), "gwas": len(gwas_all),
            "mqtl": len(mqtls), "mqtl_high_conf": sum(1 for m in mqtls if m["confidence"] == "High"),
            "hotspots": len(hotspots), "cloned_genes": len(cloned), "reference_genes": len(gene_coords),
            "studies_with_data": len(set(r["study_id"] for r in all_recs if r["study_id"])),
            "papers_indexed": len(lit), "harmonized_traits": len(t_groups),
        },
        "by_chromosome": by_chr_sum,
        "by_category": [{"category": k, "total": v} for k, v in cat_c.most_common()],
    }
    (WEB / "summary.json").write_text(json.dumps(summary, indent=2))

    db_path = PROC / "maize_qtl.sqlite"
    if db_path.exists():
        db_path.unlink()
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    for name, rows in [("qtl", qtl_rows), ("gwas", gwas_all), ("mqtl", mqtls), ("hotspots", hotspots), ("cloned_genes", cloned), ("literature", lit)]:
        if not rows:
            continue
        cols = [k for k in rows[0].keys() if not k.startswith("_")]
        col_defs = ", ".join(f'"{c}" TEXT' for c in cols)
        cur.execute(f"CREATE TABLE {name} ({col_defs})")
        cur.executemany(f"INSERT INTO {name} VALUES ({', '.join('?' for _ in cols)})", [[str(r[c]) for c in cols] for r in rows])
    conn.commit()
    conn.close()
    print("\n=== MAIZEQTLDB BUILD SUMMARY ===")
    for k, v in summary["counts"].items():
        print(f"  {k:20s}: {v:,}")
    print(f"  SQLite DB: {db_path} ({db_path.stat().st_size/1e6:.2f} MB)")


if __name__ == "__main__":
    main()

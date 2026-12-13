#!/usr/bin/env python3
"""Fill a blank MPPS from the stamp on that doctor's informes. Dry-run unless --apply.

  PYTHONPATH=scripts .venv/bin/python scripts/medico_informe_mpps.py
  PYTHONPATH=scripts .venv/bin/python scripts/medico_informe_mpps.py --apply

The informe pages are the ones the ficha lists: report_kind informe, not a
duplicate, and the doctor is the canonical médico of that visit. Each page is
the blob the ficha shows. The image is the local backup file that was uploaded,
not a download. pdftoppm renders one PDF page; a photo or slide is cropped
with ffmpeg. Only the top and bottom bands are read, at 200 dpi for PDFs.

parse_doctors supplies the license. It is kept only when the doctor named
nearest that license is this doctor. One distinct number across the informes
is a proposal. Two numbers, or a number already stored on another doctor, are
left blank. A stored MPPS is never replaced. provisional_key stays.

Stdout is counts. Proposals go to output/runs/ (git-ignored) as medico id,
document id, and the number. Diagnosis and patient names are not written.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

sys.path.insert(0, str(Path(__file__).resolve().parent))

import provenance  # noqa: E402
from clinical_parse import _MPPS, parse_page  # noqa: E402
from env_load import load_env  # noqa: E402
from invoice_rules import fold  # noqa: E402
from medico_resolve import name_match, name_tokens  # noqa: E402
from ocr_invoice_pages import BACKUP, _child_env, _render_office, _tesseract  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
STAMP_CACHE = ROOT / "output" / "invoices" / "ocr" / "stamp"
REVIEW_PATH = ROOT / "output" / "runs" / "medico-informe-mpps.jsonl"
DPI = 200
TOP_BAND = 0.25
BOTTOM_BAND = 0.35
WORKERS = 4
RULE_ID = "medico_informe_stamp"

PAGES_SQL = """
SELECT canon.id::text AS medico_id,
       canon.name_folded,
       d.id::text AS document_id,
       sf.backup_path,
       d.page_index
FROM avila.medico canon
JOIN avila.medico alias ON coalesce(alias.merged_into, alias.id) = canon.id
JOIN avila.atencion a ON a.medico_id = alias.id
JOIN LATERAL unnest(
  CASE
    WHEN a.document_ids IS NULL OR cardinality(a.document_ids) = 0
    THEN ARRAY[a.primary_document_id]
    ELSE a.document_ids
  END
) AS doc_id ON true
JOIN avila.document d ON d.id = doc_id
JOIN avila.source_file sf ON sf.id = d.source_file_id
WHERE canon.merged_into IS NULL
  AND canon.mpps IS NULL
  AND a.report_kind = 'informe'
  AND a.link_status <> 'duplicate'
"""


def _folded_lines(text: str) -> list[str]:
    return [fold(line) for line in text.splitlines() if line.strip()]


def _license_line(lines: list[str], number: str) -> int | None:
    for index, line in enumerate(lines):
        match = _MPPS.search(line)
        if match and re.sub(r"\D", "", match.group(1)) == number:
            return index
    return None


def _nearest_name(named: list[dict], lines: list[str], number: str) -> str | None:
    """Folded name closest to this license. A name above the number wins a tie."""
    license_at = _license_line(lines, number)
    if license_at is None or not named:
        return None
    nearest = min(
        named,
        key=lambda doctor: (
            abs(int(doctor["line_index"]) - license_at),
            0 if int(doctor["line_index"]) <= license_at else 1,
            -int(doctor["line_index"]),
        ),
    )
    return str(nearest.get("name_folded") or "")


def stamp_numbers(name_folded: str, texts: list[str]) -> set[str]:
    """MPPS values whose nearest stamp name is this doctor. Each text is one band."""
    tokens = name_tokens(name_folded)
    if len(tokens) < 2:
        return set()
    found: set[str] = set()
    for text in texts:
        if not text or not text.strip():
            continue
        lines = _folded_lines(text)
        doctors = parse_page(text)["doctors"]
        named = [doctor for doctor in doctors if len(name_tokens(doctor.get("name_folded"))) >= 2]
        numbers = {doctor["mpps"] for doctor in doctors if doctor.get("mpps")}
        for number in numbers:
            owner = _nearest_name(named, lines, number)
            if owner and name_match(tokens, name_tokens(owner)):
                found.add(number)
    return found


def classify(found: set[str], taken: set[str]) -> tuple[str, str | None]:
    """One unused number fills. Two numbers conflict. A stored number is taken."""
    if not found:
        return "none", None
    if len(found) > 1:
        return "conflict", None
    number = next(iter(found))
    if number in taken:
        return "taken", None
    return "fill", number


def _stamp_cache_path(relative: str) -> Path:
    digest = hashlib.sha256(relative.encode("utf-8")).hexdigest()
    return STAMP_CACHE / f"{digest}.json"


def _read_stamp_cache(relative: str) -> dict[str, dict]:
    target = _stamp_cache_path(relative)
    if not target.is_file():
        return {}
    try:
        payload = json.loads(target.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}
    pages = payload.get("pages")
    return pages if isinstance(pages, dict) else {}


def _write_stamp_cache(relative: str, pages: dict[str, dict]) -> None:
    target = _stamp_cache_path(relative)
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix(".json.tmp")
    tmp.write_text(json.dumps({"pages": pages}, ensure_ascii=False), encoding="utf-8")
    tmp.replace(target)


def _run(argv: list[str], timeout: int) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        argv,
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
        env=_child_env(),
    )


def _pdf_size(pdf: Path, page: int) -> tuple[int, int] | None:
    proc = _run(["pdfinfo", "-f", str(page), "-l", str(page), str(pdf)], 30)
    if proc.returncode != 0:
        return None
    match = None
    for line in proc.stdout.splitlines():
        if "size" not in line.lower():
            continue
        match = re.search(r"([\d.]+)\s*x\s*([\d.]+)\s*pts", line)
        if match:
            break
    if not match:
        return None
    width = max(1, int(round(float(match.group(1)) * DPI / 72)))
    height = max(1, int(round(float(match.group(2)) * DPI / 72)))
    return width, height


def _pdftoppm_crop(pdf: Path, page: int, x: int, y: int, width: int, height: int, prefix: Path) -> str:
    proc = _run(
        [
            "pdftoppm",
            "-png",
            "-r",
            str(DPI),
            "-gray",
            "-f",
            str(page),
            "-l",
            str(page),
            "-singlefile",
            "-x",
            str(x),
            "-y",
            str(y),
            "-W",
            str(width),
            "-H",
            str(height),
            str(pdf),
            str(prefix),
        ],
        90,
    )
    if proc.returncode != 0 or not prefix.with_suffix(".png").is_file():
        return "render_failed"
    return ""


def _pdf_bands(pdf: Path, page: int, dest: Path) -> tuple[Path | None, Path | None, str]:
    size = _pdf_size(pdf, page)
    if size is None:
        return None, None, "render_failed"
    width, height = size
    top_h = max(1, int(height * TOP_BAND))
    bot_h = max(1, int(height * BOTTOM_BAND))
    bot_y = max(0, height - bot_h)
    top = dest / "top"
    bottom = dest / "bottom"
    if _pdftoppm_crop(pdf, page, 0, 0, width, top_h, top):
        return None, None, "render_failed"
    if _pdftoppm_crop(pdf, page, 0, bot_y, width, bot_h, bottom):
        return None, None, "render_failed"
    return top.with_suffix(".png"), bottom.with_suffix(".png"), ""


def _image_size(image: Path) -> tuple[int, int] | None:
    proc = _run(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=width,height",
            "-of",
            "csv=s=x:p=0",
            str(image),
        ],
        30,
    )
    parts = (proc.stdout or "").strip().split("x")
    if proc.returncode != 0 or len(parts) != 2:
        return None
    try:
        return max(1, int(parts[0])), max(1, int(parts[1]))
    except ValueError:
        return None


def _ffmpeg_crop(image: Path, width: int, height: int, x: int, y: int, dest: Path) -> str:
    proc = _run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(image),
            "-vf",
            f"crop={width}:{height}:{x}:{y}",
            "-frames:v",
            "1",
            str(dest),
        ],
        60,
    )
    if proc.returncode != 0 or not dest.is_file():
        return "render_failed"
    return ""


def _raster_bands(image: Path, dest: Path) -> tuple[Path | None, Path | None, str]:
    size = _image_size(image)
    if size is None:
        return None, None, "render_failed"
    width, height = size
    top_h = max(1, int(height * TOP_BAND))
    bot_h = max(1, int(height * BOTTOM_BAND))
    bot_y = max(0, height - bot_h)
    top = dest / "top.png"
    bottom = dest / "bottom.png"
    if _ffmpeg_crop(image, width, top_h, 0, 0, top):
        return None, None, "render_failed"
    if _ffmpeg_crop(image, width, bot_h, 0, bot_y, bottom):
        return None, None, "render_failed"
    return top, bottom, ""


def render_bands(source: Path, page: int, dest: Path) -> tuple[Path | None, Path | None, str]:
    """Top and bottom stamp bands of one backup page."""
    suffix = source.suffix.lower()
    if suffix == ".pdf":
        return _pdf_bands(source, page, dest)
    if suffix in {".jpg", ".jpeg", ".png", ".tif", ".tiff"}:
        if page != 1:
            return None, None, "no_page"
        return _raster_bands(source, dest)
    if suffix in {".pptx", ".potx"}:
        images, error = _render_office(source, dest)
        if error and not images:
            return None, None, "render_failed"
        if page < 1 or page > len(images) or images[page - 1] is None:
            return None, None, "no_page"
        slide = dest / "slide"
        slide.mkdir(parents=True, exist_ok=True)
        return _raster_bands(images[page - 1], slide)
    return None, None, "unsupported"


def ocr_page(relative: str, page: int) -> dict[str, str]:
    source = BACKUP / relative
    if not source.is_file():
        return {"top": "", "bottom": "", "error": "missing"}
    try:
        with tempfile.TemporaryDirectory(prefix="avila-stamp-") as tmp:
            folder = Path(tmp)
            top, bottom, error = render_bands(source, page, folder)
            if error or top is None or bottom is None:
                return {"top": "", "bottom": "", "error": error or "render_failed"}
            top_text, top_err = _tesseract(top)
            bottom_text, bottom_err = _tesseract(bottom)
            return {
                "top": top_text,
                "bottom": bottom_text,
                "error": top_err or bottom_err,
            }
    except (OSError, subprocess.TimeoutExpired):
        return {"top": "", "bottom": "", "error": "render_failed"}


def _page_key(relative: str, page: int) -> tuple[str, int]:
    return relative, page


def read_bands(pages: list[dict]) -> dict[tuple[str, int], dict[str, str]]:
    """OCR each distinct informe page once. Cached bands are reused."""
    needed: dict[tuple[str, int], None] = {}
    cached: dict[str, dict[str, dict]] = {}
    out: dict[tuple[str, int], dict[str, str]] = {}
    for row in pages:
        key = _page_key(row["backup_path"], int(row["page_index"]))
        if key in needed or key in out:
            continue
        relative = row["backup_path"]
        if relative not in cached:
            cached[relative] = _read_stamp_cache(relative)
        stored = cached[relative].get(str(key[1]))
        if isinstance(stored, dict) and "top" in stored and "bottom" in stored:
            out[key] = {"top": stored.get("top") or "", "bottom": stored.get("bottom") or "", "error": stored.get("error") or ""}
            provenance.counters["cache_hit_pages"] += 1
            continue
        needed[key] = None
    if not needed:
        return out
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = {pool.submit(ocr_page, relative, page): (relative, page) for relative, page in needed}
        done = 0
        for future in as_completed(futures):
            relative, page = futures[future]
            band = future.result()
            out[(relative, page)] = band
            cached[relative][str(page)] = band
            _write_stamp_cache(relative, cached[relative])
            if band.get("error"):
                provenance.counters["render_failed"] += 1
            elif not (band.get("top") or "").strip() and not (band.get("bottom") or "").strip():
                provenance.counters["empty_bands"] += 1
            else:
                provenance.counters["ocr_pages"] += 1
            done += 1
            if done % 100 == 0:
                print(f"stamp-pages {done}", flush=True)
    return out


def proposals_for(pages: list[dict], bands: dict[tuple[str, int], dict[str, str]], taken: set[str]) -> tuple[dict[str, dict], list[dict]]:
    grouped: dict[str, list[dict]] = defaultdict(list)
    for row in pages:
        grouped[row["medico_id"]].append(row)
    proposals: dict[str, dict] = {}
    reviews: list[dict] = []
    claimed = set(taken)
    for medico_id in sorted(grouped):
        rows = grouped[medico_id]
        by_number: dict[str, list[str]] = defaultdict(list)
        for row in rows:
            band = bands.get(_page_key(row["backup_path"], int(row["page_index"]))) or {}
            for number in stamp_numbers(row["name_folded"], [band.get("top") or "", band.get("bottom") or ""]):
                by_number[number].append(row["document_id"])
        kind, number = classify(set(by_number), taken)
        if kind == "none":
            provenance.counters["doctors_none"] += 1
            continue
        document_ids = sorted({doc for docs in by_number.values() for doc in docs})
        if kind == "conflict":
            provenance.counters["stamp_conflict"] += 1
            reviews.append({"reason": "stamp_conflict", "medico_id": medico_id, "document_ids": document_ids})
            continue
        if kind == "taken" or number in claimed:
            provenance.counters["conflict_mpps"] += 1
            reviews.append({"reason": "taken", "medico_id": medico_id, "document_id": document_ids[0]})
            continue
        claimed.add(number)
        document_id = by_number[number][0]
        proposals[medico_id] = {"mpps": number, "document_id": document_id}
        reviews.append({"reason": "fill", "medico_id": medico_id, "document_id": document_id, "mpps": number})
    return proposals, reviews


def apply_proposals(cur, proposals: dict[str, dict], taken: set[str]) -> None:
    for medico_id in sorted(proposals):
        proposal = proposals[medico_id]
        number = proposal["mpps"]
        if number in taken:
            provenance.counters["conflict_mpps"] += 1
            continue
        cur.execute("SAVEPOINT mpps_fill")
        try:
            cur.execute(
                """
                UPDATE avila.medico
                SET mpps = COALESCE(NULLIF(btrim(mpps), ''), %s),
                    updated_at = now()
                WHERE id = %s::uuid AND merged_into IS NULL AND mpps IS NULL
                """,
                (number, medico_id),
            )
            if cur.rowcount != 1:
                cur.execute("ROLLBACK TO SAVEPOINT mpps_fill")
                provenance.counters["already_set"] += 1
                continue
            provenance.record(
                cur,
                entity="medico",
                entity_id=medico_id,
                field="mpps",
                old=None,
                new=number,
                rule_id=RULE_ID,
                source_kind="ocr",
                source_ref=proposal["document_id"],
            )
            cur.execute("RELEASE SAVEPOINT mpps_fill")
        except psycopg.errors.UniqueViolation:
            cur.execute("ROLLBACK TO SAVEPOINT mpps_fill")
            provenance.counters["conflict_mpps"] += 1
            continue
        taken.add(number)
        provenance.counters["fill_mpps"] += 1


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--limit", type=int, default=0, help="Stop after this many doctors")
    args = parser.parse_args()
    env = load_env()
    url = env.get("DATABASE_URL_UNPOOLED") or env.get("DATABASE_URL")
    if not url:
        sys.exit("DATABASE_URL_UNPOOLED missing from .env")
    if not BACKUP.is_dir():
        sys.exit("Avila-backup is not present")

    provenance.start_run(url, "medico_informe_mpps", {"apply": args.apply, "limit": args.limit}, apply=args.apply)
    with psycopg.connect(url, row_factory=dict_row) as conn, conn.cursor() as cur:
        cur.execute("SELECT count(*)::int AS n FROM avila.medico WHERE merged_into IS NULL AND mpps IS NULL")
        provenance.counters["missing_mpps"] = cur.fetchone()["n"]
        cur.execute("SELECT mpps FROM avila.medico WHERE mpps IS NOT NULL")
        taken = {row["mpps"] for row in cur.fetchall() if row["mpps"]}
        cur.execute(PAGES_SQL)
        pages = list(cur.fetchall())
        conn.rollback()

    if args.limit:
        keep = []
        seen: set[str] = set()
        for row in pages:
            if row["medico_id"] not in seen and len(seen) >= args.limit:
                continue
            seen.add(row["medico_id"])
            keep.append(row)
        pages = keep
    doctors = {row["medico_id"] for row in pages}
    provenance.counters["doctors_with_informe"] = len(doctors)
    provenance.counters["informe_pages"] = len({(row["backup_path"], row["page_index"]) for row in pages})
    bands = read_bands(pages)
    proposals, reviews = proposals_for(pages, bands, taken)

    with psycopg.connect(url, row_factory=dict_row) as conn, conn.cursor() as cur:
        apply_proposals(cur, proposals, taken)
        if args.apply:
            conn.commit()
        else:
            conn.rollback()

    REVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    REVIEW_PATH.write_text(
        "".join(json.dumps(row, ensure_ascii=False) + "\n" for row in reviews),
        encoding="utf-8",
    )
    provenance.counters["review_rows"] = len(reviews)
    provenance.finish_run(url)
    counts = {key: value for key, value in sorted(provenance.counters.items()) if not key.startswith("prov:")}
    print("apply" if args.apply else "dry-run", counts, flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

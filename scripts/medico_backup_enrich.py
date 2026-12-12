#!/usr/bin/env python3
"""Fill blank médico contact fields from the office roster. Dry-run unless --apply.

  PYTHONPATH=scripts .venv/bin/python scripts/medico_backup_enrich.py
  PYTHONPATH=scripts .venv/bin/python scripts/medico_backup_enrich.py --apply

Reads the clinic directory, the staff list, payment-receipt identity lines,
and one letterhead per doctor folder. Insurer contacts, payment amounts,
patient logs, and the blank service form are skipped.

A roster name is written only when exactly one unmerged doctor matches.
An empty phone, consultorio, schedule, cédula, MPPS, colegio, or RIF is
filled. A value already stored is left as it is. is_gps_staff is set, never
cleared. Stdout is counts. Unmatched names go to output/runs/ (git-ignored).

When the roster itself contains no colegio and no RIF, a second pass reads
the OCR cache for pages already linked to a doctor and fills only those two
blank fields. It does not call clinical_apply.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
import zlib
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

sys.path.insert(0, str(Path(__file__).resolve().parent))

import provenance  # noqa: E402
from env_load import load_env  # noqa: E402
from invoice_rules import fold  # noqa: E402
from ocr_invoice_pages import _read_cache  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
BACKUP = ROOT / "backup-3"
REVIEW_PATH = ROOT / "output" / "runs" / "medico-backup-review.jsonl"
GPS_RIF_DIGITS = "41029281"
TITLE_TOKENS = {"DR", "DRA", "DOCTOR", "DOCTORA"}
NA = {"N/A", "NA", "S/N", "-", "—"}
FILL_FIELDS = (
    "phone",
    "consultorio_address",
    "schedule_text",
    "cedula",
    "mpps",
    "colegio_number",
    "rif",
)
STAMP_TYPES = ("informe_medico", "laboratorio", "imagenologia")

_COLEGIO = re.compile(
    r"(?:COLEGIO(?:\s+DE)?\s+MEDICOS?|C\s*\.?\s*M\s*\.?\s*T|CDMD|COMEM|C\s*\.?\s*M)"
    r"\s*[:;.\-]?\s*(\d[\d.\s]{2,10})",
    re.I,
)
_RIF = re.compile(
    r"R\s*\.?\s*I\s*\.?\s*F\s*[\s:.\-]*([VE])\s*[\s\-]*(\d[\d\s]{5,12})(?:\s*-\s*(\d))?",
    re.I,
)
_MPPS = re.compile(r"M\s*\.?\s*P\s*\.?\s*P\s*\.?\s*S\s*[:.\-]?\s*(\d[\d.\s]{2,10})", re.I)
_CEDULA = re.compile(r"\b([VE])\s*-?\s*([\d.]{6,12})\b", re.I)
_PHONE = re.compile(r"(?:TELF(?:ONO)?|CEL(?:ULAR)?)\s*[:.]?\s*([0-9][0-9\s\-/]{6,24})", re.I)
_DR_LINE = re.compile(r"^DR[A]?\.?\s+(.+)$", re.I)
_HOURS = re.compile(r"HORARIO|LUNES|VIERNES|SABADO|DOMINGO|\bAM\b|\bPM\b|MANANA|TARDE", re.I)


@dataclass
class RosterRow:
    name: str
    source_ref: str
    phone: str | None = None
    consultorio_address: str | None = None
    schedule_text: str | None = None
    cedula: str | None = None
    mpps: str | None = None
    colegio_number: str | None = None
    rif: str | None = None
    gps_staff: bool = False
    extras: dict = field(default_factory=dict)

    def values(self) -> dict[str, str | None]:
        return {name: getattr(self, name) for name in FILL_FIELDS}


def name_key(name: str | None) -> str:
    tokens = []
    for token in fold(name or "").split():
        if token in TITLE_TOKENS or len(token) < 2:
            continue
        tokens.append(token)
    return " ".join(tokens)


def _digits(raw: str | None, low: int, high: int) -> str | None:
    if not raw:
        return None
    digits = re.sub(r"\D", "", raw)
    if not low <= len(digits) <= high:
        return None
    return digits


def clean_phone(raw: str | None) -> str | None:
    text = " ".join((raw or "").split())
    if not text or text.upper() in NA:
        return None
    digits = re.sub(r"\D", "", text)
    if len(digits) < 7:
        return None
    return text[:80]


def clean_text(raw: str | None, low: int = 4) -> str | None:
    text = " ".join((raw or "").split())
    if not text or text.upper() in NA or len(text) < low:
        return None
    return text[:240]


def clean_cedula(raw: str | None) -> str | None:
    match = _CEDULA.search(raw or "")
    if not match:
        return None
    digits = _digits(match.group(2), 6, 9)
    if not digits:
        return None
    return match.group(1).lower() + digits


def clean_mpps(raw: str | None) -> str | None:
    return _digits(raw, 4, 8)


def clean_colegio(raw: str | None) -> str | None:
    return _digits(raw, 3, 8)


def clean_rif(raw: str | None) -> str | None:
    match = _RIF.search(raw or "")
    if not match:
        return None
    digits = _digits(match.group(2), 6, 9)
    check = _digits(match.group(3), 1, 1) if match.group(3) else None
    if not digits or digits == GPS_RIF_DIGITS or (digits + (check or "")).startswith(GPS_RIF_DIGITS):
        return None
    body = digits + (check or "")
    return f"{match.group(1).upper()}-{body}"


def licenses_in(text: str) -> dict[str, str | None]:
    """Colegio, RIF, MPPS, and a labeled phone. The clinic RIF is ignored."""
    colegio = clean_colegio(_COLEGIO.search(text).group(1) if _COLEGIO.search(text) else None)
    rif = clean_rif(text)
    mpps = clean_mpps(_MPPS.search(text).group(1) if _MPPS.search(text) else None)
    phone_match = _PHONE.search(text)
    phone = clean_phone(phone_match.group(1) if phone_match else None)
    return {"colegio_number": colegio, "rif": rif, "mpps": mpps, "phone": phone}


def docx_paragraphs(path: Path) -> list[str]:
    try:
        xml = zipfile.ZipFile(path).read("word/document.xml").decode("utf-8")
    except (zipfile.BadZipFile, KeyError, OSError, zlib.error):
        return []
    parts = re.findall(r"<w:p[\s>].*?</w:p>", xml)
    out = []
    for part in parts:
        text = " ".join(re.sub(r"<[^>]+>", "", part).split())
        if text:
            out.append(text)
    return out


def parse_directory_rows(rows: list[list[str]], source_ref: str) -> list[RosterRow]:
    """Doctor sheet rows. The first TELÉFONO is the doctor; the second is the secretary."""
    header_at = None
    indexes: dict[str, int] = {}
    for index, row in enumerate(rows):
        folded = [fold(cell) for cell in row]
        if not any("DOCTOR" in cell for cell in folded):
            continue
        phone_seen = 0
        for col, label in enumerate(folded):
            if "DOCTOR" in label:
                indexes["name"] = col
            elif "TELEFONO" in label:
                phone_seen += 1
                if phone_seen == 1:
                    indexes["phone"] = col
            elif "DIRECCION" in label:
                indexes["address"] = col
            elif "OBSERV" in label:
                indexes["note"] = col
        if "name" in indexes:
            header_at = index
            break
    if header_at is None:
        return []

    parsed: list[RosterRow] = []
    for row in rows[header_at + 1 :]:
        name = row[indexes["name"]] if indexes["name"] < len(row) else ""
        if not name_key(name):
            if parsed:
                extra_address = row[indexes["address"]] if "address" in indexes and indexes["address"] < len(row) else ""
                extra_note = row[indexes["note"]] if "note" in indexes and indexes["note"] < len(row) else ""
                parsed[-1].consultorio_address = _join(parsed[-1].consultorio_address, clean_text(extra_address, 3))
                note = clean_text(extra_note, 3)
                if note and _HOURS.search(note):
                    parsed[-1].schedule_text = _join(parsed[-1].schedule_text, note)
            continue
        note = row[indexes["note"]] if "note" in indexes and indexes["note"] < len(row) else ""
        schedule = clean_text(note) if _HOURS.search(note or "") else None
        phone = row[indexes["phone"]] if "phone" in indexes and indexes["phone"] < len(row) else ""
        address = row[indexes["address"]] if "address" in indexes and indexes["address"] < len(row) else ""
        parsed.append(
            RosterRow(
                name=name,
                source_ref=source_ref,
                phone=clean_phone(phone),
                consultorio_address=clean_text(address),
                schedule_text=schedule,
                gps_staff=True,
            )
        )
    return parsed


def parse_staff_paragraphs(paragraphs: list[str], source_ref: str) -> list[RosterRow]:
    rows: list[RosterRow] = []
    current: RosterRow | None = None
    for paragraph in paragraphs:
        if _DR_LINE.match(paragraph):
            if current and name_key(current.name):
                rows.append(current)
            current = RosterRow(name=_DR_LINE.match(paragraph).group(1), source_ref=source_ref, gps_staff=True)
            continue
        if current is None:
            continue
        upper = fold(paragraph)
        if upper.startswith("CONSULTORIO") or upper.startswith("CONSULT"):
            current.consultorio_address = _join(current.consultorio_address, clean_text(paragraph))
        elif _HOURS.search(paragraph):
            current.schedule_text = _join(current.schedule_text, clean_text(paragraph))
        elif current.consultorio_address and not current.schedule_text and len(paragraph.split()) <= 4:
            current.consultorio_address = _join(current.consultorio_address, clean_text(paragraph, 3))
    if current and name_key(current.name):
        rows.append(current)
    return rows


def parse_receipt_rows(rows: list[list[str]], source_ref: str) -> list[RosterRow]:
    found: list[RosterRow] = []
    for row in rows:
        name = None
        cedula = None
        for cell in row:
            labeled = re.search(r"MEDICO\s+ASOCIADO\s*:\s*(.+)", cell, re.I)
            if labeled:
                name = labeled.group(1)
            if clean_cedula(cell):
                cedula = clean_cedula(cell)
        if name and cedula:
            found.append(RosterRow(name=name, source_ref=source_ref, cedula=cedula, gps_staff=True))
    return found


def parse_letterhead(paragraphs: list[str], source_ref: str) -> RosterRow | None:
    name = None
    for paragraph in paragraphs[:40]:
        match = _DR_LINE.match(paragraph)
        if match:
            name = match.group(1)
            break
    if not name_key(name):
        return None
    found = licenses_in("\n".join(paragraphs[:40]))
    return RosterRow(
        name=name or "",
        source_ref=source_ref,
        phone=found["phone"],
        mpps=found["mpps"],
        colegio_number=found["colegio_number"],
        rif=found["rif"],
        gps_staff=True,
    )


def _join(left: str | None, right: str | None) -> str | None:
    parts = [part for part in (left, right) if part]
    if not parts:
        return None
    return " ".join(parts)[:240]


def sheet_rows(path: Path) -> list[tuple[str, list[list[str]]]]:
    from openpyxl import load_workbook

    book = load_workbook(path, data_only=True, read_only=True)
    out = []
    for sheet in book.worksheets:
        rows = []
        for row in sheet.iter_rows(values_only=True):
            cells = ["" if value is None else str(value).strip() for value in row]
            if any(cells):
                rows.append(cells)
        out.append((sheet.title, rows))
    book.close()
    return out


def load_roster(backup: Path) -> tuple[list[RosterRow], int]:
    """Return roster rows and how many expected files could not be read."""
    rows: list[RosterRow] = []
    skipped = 0
    directory = backup / "GPS AVILA" / "GPS" / "Directorio medico GPS.xlsx"
    staff = backup / "GPS AVILA" / "GPS" / "STAFF DE MEDICOS GPS AVILA.docx"
    receipts = backup / "GPS AVILA" / "RECIBOS DE PAGO MEDICOS.xlsx"
    gomez = backup / "Dra. KG" / "Documentos" / "Constancia Medica Dra Gomez.docx"
    maya = backup / "DRA MAYA" / "INFORMES" / "CONSTANCIAS.docx"
    unreadable = backup / "GPS AVILA" / "CONVENIO MEDICO ASOCIADOS.docx"

    if unreadable.is_file():
        if not docx_paragraphs(unreadable):
            skipped += 1

    for _title, sheet in sheet_rows(directory):
        parsed = parse_directory_rows(sheet, directory.relative_to(ROOT).as_posix())
        if parsed:
            rows.extend(parsed)
    rows.extend(parse_staff_paragraphs(docx_paragraphs(staff), staff.relative_to(ROOT).as_posix()))
    for title, sheet in sheet_rows(receipts):
        rows.extend(parse_receipt_rows(sheet, f"{receipts.relative_to(ROOT).as_posix()}#{title}"))
    for path in (gomez, maya):
        letter = parse_letterhead(docx_paragraphs(path), path.relative_to(ROOT).as_posix())
        if letter:
            rows.append(letter)
        elif path.is_file():
            skipped += 1
    return rows, skipped


def match_name(doctors: list[dict], roster_name: str) -> tuple[dict | None, str]:
    key = name_key(roster_name)
    if len(key.split()) < 2:
        return None, "short"
    tokens = key.split()
    exact = [doctor for doctor in doctors if name_key(doctor["name_folded"]) == key]
    if len(exact) == 1:
        return exact[0], "exact"
    if len(exact) > 1:
        return None, "ambiguous"
    hits = []
    for doctor in doctors:
        doc_tokens = name_key(doctor["name_folded"]).split()
        if all(token in doc_tokens for token in tokens) and len(doc_tokens) - len(tokens) <= 1:
            hits.append(doctor)
    if len(hits) == 1:
        return hits[0], "tokens"
    if len(hits) > 1:
        return None, "ambiguous"
    return None, "unmatched"


def merged_fields(rows: list[RosterRow]) -> tuple[dict[str, str], list[str], bool]:
    chosen: dict[str, str] = {}
    conflicts: list[str] = []
    for name in FILL_FIELDS:
        values = []
        for row in rows:
            value = getattr(row, name)
            if value and value not in values:
                values.append(value)
        if len(values) == 1:
            chosen[name] = values[0]
        elif len(values) > 1:
            conflicts.append(name)
    return chosen, conflicts, any(row.gps_staff for row in rows)


def blank(value: str | None) -> bool:
    return value is None or not str(value).strip()


def _page_text(cache: dict[tuple[str, int], str | None], backup_path: str, page_index: int) -> str | None:
    key = (backup_path, page_index)
    if key not in cache:
        cache[key] = _cache_text(backup_path, page_index)
        provenance.counters["cache_hit" if cache[key] is not None else "cache_miss"] += 1
    return cache[key]


def stamp_candidates(text: str, name: str, mpps: str | None) -> dict[str, str]:
    """One colegio and one RIF when they sit on the doctor's stamp and do not conflict."""
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    key = name_key(name)
    anchors = []
    for index, line in enumerate(lines):
        own_name = key and key in name_key(line)
        own_mpps = bool(mpps) and mpps == clean_mpps(_MPPS.search(line).group(1) if _MPPS.search(line) else None)
        if own_name or own_mpps:
            anchors.append(index)
    if not anchors:
        return {}
    windows = []
    for index in anchors:
        windows.append("\n".join(lines[max(0, index - 2) : index + 3]))
    found = [licenses_in(window) for window in windows]
    out: dict[str, str] = {}
    for field_name in ("colegio_number", "rif"):
        values = {item[field_name] for item in found if item[field_name]}
        if len(values) == 1:
            out[field_name] = values.pop()
    return out


def _cache_text(backup_path: str, page_index: int) -> str | None:
    record = _read_cache(backup_path)
    if not record:
        return None
    for page in record.get("pages") or []:
        if int(page.get("page") or 0) == int(page_index):
            return page.get("text") or ""
    return None


def collect_stamp_fills(cur, doctors_by_id: dict[str, dict]) -> dict[str, dict[str, str]]:
    """Blank colegio/RIF from OCR pages already linked to that doctor."""
    missing = [
        doctor_id
        for doctor_id, doctor in doctors_by_id.items()
        if blank(doctor.get("colegio_number")) or blank(doctor.get("rif"))
    ]
    if not missing:
        return {}
    cur.execute(
        """
        SELECT mm.medico_id::text AS medico_id, sf.backup_path, d.page_index
        FROM avila.medico_mention mm
        JOIN avila.document d ON d.id = mm.document_id
        JOIN avila.source_file sf ON sf.id = d.source_file_id
        WHERE mm.medico_id = ANY(%s::uuid[])
          AND d.document_type::text = ANY(%s)
        """,
        (missing, list(STAMP_TYPES)),
    )
    grouped: dict[str, list[tuple[str, int]]] = defaultdict(list)
    for row in cur.fetchall():
        grouped[row["medico_id"]].append((row["backup_path"], row["page_index"]))

    fills: dict[str, dict[str, str]] = {}
    page_cache: dict[tuple[str, int], str | None] = {}
    for doctor_id, pages in grouped.items():
        doctor = doctors_by_id[doctor_id]
        colegios: set[str] = set()
        rifs: set[str] = set()
        for backup_path, page_index in pages:
            text = _page_text(page_cache, backup_path, page_index)
            if text is None:
                continue
            found = stamp_candidates(text, doctor["name_folded"], doctor.get("mpps"))
            if found.get("colegio_number"):
                colegios.add(found["colegio_number"])
            if found.get("rif"):
                rifs.add(found["rif"])
        chosen: dict[str, str] = {}
        if blank(doctor.get("colegio_number")) and len(colegios) == 1:
            chosen["colegio_number"] = colegios.pop()
        elif len(colegios) > 1:
            provenance.counters["stamp_conflict_colegio"] += 1
        if blank(doctor.get("rif")) and len(rifs) == 1:
            chosen["rif"] = rifs.pop()
        elif len(rifs) > 1:
            provenance.counters["stamp_conflict_rif"] += 1
        if chosen:
            fills[doctor_id] = chosen
    return fills


def apply_fills(cur, doctors_by_id: dict[str, dict], proposals: dict[str, dict]) -> None:
    taken_mpps = {doctor["mpps"] for doctor in doctors_by_id.values() if doctor.get("mpps")}
    for doctor_id, proposal in proposals.items():
        doctor = doctors_by_id[doctor_id]
        incoming: dict[str, str | None] = {name: None for name in FILL_FIELDS}
        changed = False
        for field_name in FILL_FIELDS:
            new = proposal.get(field_name)
            if not new or not blank(doctor.get(field_name)):
                continue
            if field_name == "mpps" and new in taken_mpps:
                provenance.counters["conflict_mpps"] += 1
                continue
            provenance.record(
                cur,
                entity="medico",
                entity_id=doctor_id,
                field=field_name,
                old=doctor.get(field_name),
                new=new,
                rule_id=proposal.get("_rule", "medico_backup_roster"),
                source_kind=proposal.get("_kind", "workbook"),
                source_ref=proposal.get("_ref"),
            )
            incoming[field_name] = new
            doctor[field_name] = new
            if field_name == "mpps":
                taken_mpps.add(new)
            provenance.counters[f"fill_{field_name}"] += 1
            changed = True
        gps = bool(proposal.get("gps_staff") and not doctor.get("is_gps_staff"))
        if gps:
            provenance.record(
                cur,
                entity="medico",
                entity_id=doctor_id,
                field="is_gps_staff",
                old=False,
                new=True,
                rule_id=proposal.get("_rule", "medico_backup_roster"),
                source_kind=proposal.get("_kind", "workbook"),
                source_ref=proposal.get("_ref"),
            )
            doctor["is_gps_staff"] = True
            provenance.counters["fill_gps_staff"] += 1
            changed = True
        if not changed:
            continue
        cur.execute(
            """
            UPDATE avila.medico SET
              phone = COALESCE(NULLIF(btrim(phone), ''), %s),
              consultorio_address = COALESCE(NULLIF(btrim(consultorio_address), ''), %s),
              schedule_text = COALESCE(NULLIF(btrim(schedule_text), ''), %s),
              cedula = COALESCE(NULLIF(btrim(cedula), ''), %s),
              mpps = COALESCE(NULLIF(btrim(mpps), ''), %s),
              colegio_number = COALESCE(NULLIF(btrim(colegio_number), ''), %s),
              rif = COALESCE(NULLIF(btrim(rif), ''), %s),
              is_gps_staff = is_gps_staff OR %s,
              updated_at = now()
            WHERE id = %s::uuid AND merged_into IS NULL
            """,
            (
                incoming["phone"],
                incoming["consultorio_address"],
                incoming["schedule_text"],
                incoming["cedula"],
                incoming["mpps"],
                incoming["colegio_number"],
                incoming["rif"],
                gps,
                doctor_id,
            ),
        )
        provenance.counters["doctors_updated"] += 1


def build_proposals(doctors: list[dict], roster: list[RosterRow]) -> tuple[dict[str, dict], list[dict]]:
    grouped: dict[str, list[RosterRow]] = defaultdict(list)
    reviews: list[dict] = []
    for row in roster:
        doctor, reason = match_name(doctors, row.name)
        if doctor is None:
            provenance.counters[f"roster_{reason}"] += 1
            reviews.append({"reason": reason, "name_key": name_key(row.name), "source_ref": row.source_ref})
            continue
        provenance.counters["roster_matched"] += 1
        grouped[doctor["id"]].append(row)

    proposals: dict[str, dict] = {}
    for doctor_id, rows in grouped.items():
        chosen, conflicts, gps = merged_fields(rows)
        for conflict in conflicts:
            provenance.counters[f"conflict_{conflict}"] += 1
        proposal = dict(chosen)
        proposal["gps_staff"] = gps
        proposal["_rule"] = "medico_backup_roster"
        proposal["_kind"] = "workbook" if rows[0].source_ref.endswith(".xlsx") else "path"
        proposal["_ref"] = rows[0].source_ref
        if chosen or gps:
            proposals[doctor_id] = proposal
    return proposals, reviews


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    env = load_env()
    url = env.get("DATABASE_URL_UNPOOLED") or env.get("DATABASE_URL")
    if not url:
        sys.exit("DATABASE_URL_UNPOOLED missing from .env")
    if not BACKUP.is_dir():
        sys.exit("backup-3 is not present")

    roster, skipped = load_roster(BACKUP)
    provenance.start_run(url, "medico_backup_enrich", {"apply": args.apply}, apply=args.apply)
    provenance.counters["roster_rows"] = len(roster)
    provenance.counters["files_skipped"] = skipped
    reviews: list[dict] = []
    with psycopg.connect(url, row_factory=dict_row) as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT id::text AS id, full_name, name_folded, mpps, colegio_number, rif,
                   phone, consultorio_address, schedule_text, cedula, is_gps_staff
            FROM avila.medico
            WHERE merged_into IS NULL
            """
        )
        doctors = list(cur.fetchall())
        proposals, reviews = build_proposals(doctors, roster)
        by_id = {doctor["id"]: doctor for doctor in doctors}
        roster_adds_license = any(item.get("colegio_number") or item.get("rif") for item in proposals.values())
        apply_fills(cur, by_id, proposals)
        if not roster_adds_license:
            stamp_proposals = {
                doctor_id: {
                    **found,
                    "gps_staff": False,
                    "_rule": "medico_backup_stamp",
                    "_kind": "ocr",
                    "_ref": "ocr-cache",
                }
                for doctor_id, found in collect_stamp_fills(cur, by_id).items()
            }
            apply_fills(cur, by_id, stamp_proposals)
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

"""
smart_extractor.py – Intelligent header detection + Excel/CSV parsing.

Detection algorithm
───────────────────
Each row is scored 0-100 on six criteria:
  1. Text ratio          (30 pts) – proportion of cells that are strings
  2. Fill ratio          (25 pts) – proportion of non-empty cells
  3. Uniqueness          (20 pts) – all values are distinct
  4. Keyword match       (15 pts) – common header words found
  5. Type-change signal  (15 pts) – row below has different data types
  6. Length sweet-spot   (10 pts) – avg string length 2-40 chars

  Bonus: multi-column rows are preferred over single-cell title rows.

Column-width determination
──────────────────────────
  Header row width is the primary authority for the table schema.
  Data rows may extend it slightly when MOST rows consistently have
  more columns (e.g. a header that missed a trailing column).
  A single outlier row (phantom cell, stray value) is ignored.

Robustness guarantees
─────────────────────
• Never raises for a low detection score — returns best-effort result.
• Uses ws.max_column (not 1000) so phantom columns don't explode width.
• Handles .xlsx, .xlsm, .xls, .xlsb via openpyxl + pandas fallbacks.
• Converts datetime / date / time cells to ISO strings automatically.
• Tries UTF-8 → UTF-8-BOM → Latin-1 → CP1252 for CSV files.
• Tries comma, semicolon, tab, and pipe as CSV delimiters.
"""
from __future__ import annotations

import io
import re
from collections import Counter
from datetime import date, datetime, time
from pathlib import Path
from typing import Any, Optional, Union

import openpyxl
import pandas as pd

try:
    import pdfplumber as _pdfplumber
    _HAS_PDFPLUMBER = True
except ImportError:
    _HAS_PDFPLUMBER = False

try:
    import docx as _docx
    _HAS_DOCX = True
except ImportError:
    _HAS_DOCX = False

# ── constants ──────────────────────────────────────────────────────────────────

HEADER_KEYWORDS = frozenset(
    """
    id name date time year month day amount total price cost qty quantity
    count number num no code type status description note comment
    email phone address city state country zip region department
    category label tag product item order customer client user employee
    salary revenue profit loss rate percent score rank level weight height
    nin bvn account ref reference serial gender age dob birth nationality
    first last middle phone mobile fax title position grade band
    """.split()
)

MAX_SCAN_ROWS = 30      # rows scanned during header detection
MAX_REAL_COLS = 256     # hard cap — no legitimate spreadsheet has more
CSV_ENCODINGS = ["utf-8-sig", "utf-8", "latin-1", "cp1252"]


# ── value normalisation ───────────────────────────────────────────────────────

def _clean_value(v: Any) -> Any:
    """
    Normalise a cell value for storage / JSON serialisation.
    datetime/date/time → ISO string; float NaN/inf → None.
    """
    if v is None:
        return None
    if isinstance(v, datetime):
        return v.isoformat(sep=" ", timespec="seconds")
    if isinstance(v, date):
        return v.isoformat()
    if isinstance(v, time):
        return v.isoformat(timespec="seconds")
    if isinstance(v, float):
        return None if str(v) in ("nan", "inf", "-inf") else v
    return v


def _trim_trailing_nones(values: list[Any]) -> list[Any]:
    """Remove trailing None / blank-string entries from a list."""
    i = len(values)
    while i > 0 and (values[i - 1] is None or str(values[i - 1]).strip() == ""):
        i -= 1
    return values[:i]


def _is_empty(v: Any) -> bool:
    return v is None or str(v).strip() == ""


# ── merged-cell expansion ─────────────────────────────────────────────────────

def _expand_merged_cells(ws) -> dict[tuple[int, int], Any]:
    lookup: dict[tuple[int, int], Any] = {}
    for merge_range in ws.merged_cells.ranges:
        anchor_val = ws.cell(merge_range.min_row, merge_range.min_col).value
        for r in range(merge_range.min_row, merge_range.max_row + 1):
            for c in range(merge_range.min_col, merge_range.max_col + 1):
                lookup[(r, c)] = anchor_val
    return lookup


def _sheet_to_rows(ws) -> list[list[Any]]:
    """
    Convert an openpyxl worksheet to a list of row lists.

    Uses ws.max_column (the actual rightmost used column) instead of a
    hardcoded 1000.  Caps at MAX_REAL_COLS (256) to guard against
    corrupted or phantom-column workbooks.
    """
    merged   = _expand_merged_cells(ws)
    max_col  = min(ws.max_column or 1, MAX_REAL_COLS)
    result   = []
    for row in ws.iter_rows(max_col=max_col):
        cols = [
            _clean_value(merged.get((cell.row, cell.column), cell.value))
            for cell in row
        ]
        result.append(cols)
    return result


# ── column-width consensus ────────────────────────────────────────────────────

def _consensus_width(rows: list[list[Any]]) -> int:
    """
    Return the most common (mode) non-zero trimmed row width.

    Using the mode instead of max means a single outlier row with a
    stray value in column 200 doesn't inflate the schema.
    """
    widths = [len(_trim_trailing_nones(r)) for r in rows if r]
    widths = [w for w in widths if w > 0]
    if not widths:
        return 0
    return Counter(widths).most_common(1)[0][0]


# ── header scoring ─────────────────────────────────────────────────────────────

def _score_row(
    row_vals: list[Any],
    next_row_vals: Optional[list[Any]],
    doc_width: int = 1,
) -> float:
    """Score a row as a header candidate (higher = more likely to be a header)."""
    if not row_vals:
        return 0.0

    n         = len(row_vals)
    non_empty = [v for v in row_vals if not _is_empty(v)]
    strings   = [v for v in non_empty if isinstance(v, str)]

    # 0. Minimum viability — a single-cell row cannot be the header of a
    #    multi-column table.  Assign a heavy penalty so a title like
    #    "Sales Report Q1 2024" never beats a proper header row.
    if len(non_empty) == 1 and doc_width > 2:
        return -50.0

    # 1. text ratio (30)
    text_score = (len(strings) / n) * 30

    # 2. fill ratio (25)
    fill_score = (len(non_empty) / n) * 25

    # 3. uniqueness / diversity (20)
    n_filled   = len(non_empty)
    n_unique   = len({str(v) for v in non_empty})
    if n_filled > 1:
        diversity    = n_unique / n_filled
        unique_score = 20.0 if diversity >= 0.8 else -20.0
    else:
        unique_score = 5.0

    # 4. keyword match (15)
    kw_hits = sum(
        1 for v in strings
        for word in re.findall(r"[a-z]+", str(v).lower())
        if word in HEADER_KEYWORDS
    )
    keyword_score = min(15.0, kw_hits * 5)

    # 5. type-change signal (15) — header row often has strings above numeric data
    type_change_score = 0.0
    if next_row_vals:
        h_types = [type(v).__name__ for v in row_vals]
        n_types = [type(v).__name__ for v in next_row_vals]
        diffs   = sum(a != b for a, b in zip(h_types, n_types))
        type_change_score = (diffs / n) * 15

    # 6. length sweet-spot (10) — header labels are typically short
    avg_len = sum(len(str(v)) for v in strings) / len(strings) if strings else 0
    length_score = 10.0 if 2 <= avg_len <= 40 else 0.0

    # 7. density bias — a row that fills < 20 % of the table width is a title
    doc_density = len(non_empty) / doc_width if doc_width > 0 else 0
    if doc_density < 0.2 and doc_width > 2:
        return 0.0

    return text_score + fill_score + unique_score + keyword_score + type_change_score + length_score


def _detect_header_row(rows: list[list[Any]]) -> tuple[int, float]:
    """
    Return (0-based header row index, best score).
    Never raises — always returns a best-effort result.
    """
    scan         = rows[:MAX_SCAN_ROWS]
    trimmed_rows = [_trim_trailing_nones(r) for r in scan]

    # doc_width = consensus width of the scanned rows (not max, not 1000)
    doc_width = _consensus_width(trimmed_rows) or 1

    best_idx, best_score = 0, -999.0

    for i, trimmed_row in enumerate(trimmed_rows):
        if not trimmed_row:
            continue
        next_row = trimmed_rows[i + 1] if i + 1 < len(trimmed_rows) else None
        score    = _score_row(trimmed_row, next_row, doc_width=doc_width)
        if score > best_score:
            best_score, best_idx = score, i

    # Last resort: return the first non-empty row
    if best_score <= 0:
        for i, row in enumerate(scan):
            if any(not _is_empty(v) for v in row):
                return i, 0.0

    return best_idx, round(best_score, 2)


# ── header / row assembly ─────────────────────────────────────────────────────

def _build_headers(raw_headers: list[Any], col_width: int) -> list[str]:
    """
    Build a deduplicated list of `col_width` header strings.
    Blank/None positions → col_0, col_1 …
    Duplicates → Name, Name_1, Name_2 …
    """
    headers: list[str] = []
    seen: dict[str, int] = {}
    for i in range(col_width):
        h     = raw_headers[i] if i < len(raw_headers) else None
        label = str(h).strip() if h is not None and str(h).strip() else f"col_{i}"
        if label in seen:
            seen[label] += 1
            label = f"{label}_{seen[label]}"
        else:
            seen[label] = 0
        headers.append(label)
    return headers


def _build_data_rows(
    raw_rows:  list[list[Any]],
    hdr_idx:   int,
    headers:   list[str],
    col_width: int,
) -> list[dict]:
    """Convert raw rows after the header into a list of dicts."""
    rows = []
    for row in raw_rows[hdr_idx + 1:]:
        trimmed = row[:col_width]
        if all(_is_empty(v) for v in trimmed):
            continue
        padded = trimmed + [None] * max(0, col_width - len(trimmed))
        rows.append(dict(zip(headers, padded)))
    return rows


def _resolve_col_width(
    raw_headers: list[Any],
    sample_rows: list[list[Any]],
) -> int:
    """
    Determine how many columns the table has.

    Rules (in priority order):
    1. Header row width is the baseline and the default.
    2. Only extend beyond the header if the majority (>50 %) of sample
       data rows are consistently wider — this means the header genuinely
       missed a trailing column, not that a single stray cell inflated
       the width.
    3. Never exceed MAX_REAL_COLS.
    """
    header_width = len(_trim_trailing_nones(raw_headers))
    if not sample_rows:
        return max(header_width, 1)

    widths = [len(_trim_trailing_nones(r)) for r in sample_rows if r]
    widths = [w for w in widths if w > 0]
    if not widths:
        return max(header_width, 1)

    mode_width, mode_count = Counter(widths).most_common(1)[0]
    # Only extend if the wider width is the clear majority opinion
    if mode_width > header_width and mode_count / len(widths) > 0.5:
        return min(mode_width, MAX_REAL_COLS)

    return min(max(header_width, 1), MAX_REAL_COLS)


# ── pandas fallback (handles .xls, .xlsb, some corrupt .xlsx) ────────────────

def _pandas_parse_excel(
    file_data:  Union[bytes, str, Path],
    sheet_name: Optional[str],
) -> list[list[Any]]:
    """
    Use pandas to read an Excel file into raw list-of-lists.
    Tries openpyxl → xlrd → pyxlsb engines in sequence.
    """
    engines    = ["openpyxl", "xlrd", "pyxlsb"]
    last_exc   = RuntimeError("No pandas engine succeeded.")

    for engine in engines:
        try:
            buf = (
                str(file_data)
                if isinstance(file_data, (str, Path))
                else io.BytesIO(file_data)
            )
            df = pd.read_excel(
                buf,
                sheet_name = sheet_name or 0,
                header     = None,
                dtype      = str,
                engine     = engine,
            )
            return [
                [None if pd.isna(v) else v for v in row]
                for row in df.values.tolist()
            ]
        except Exception as exc:
            last_exc = exc

    raise last_exc


# ── public API ─────────────────────────────────────────────────────────────────

def parse_excel(
    file_data:        Union[bytes, str, Path],
    sheet_name:       Optional[str] = None,
    force_header_row: Optional[int] = None,
) -> dict:
    """
    Parse an Excel file (.xlsx, .xlsm, .xls, .xlsb) with smart header detection.

    Returns
    -------
    {
      sheet_name : str,
      header_row : int,
      headers    : [str, ...],
      rows       : [{col: value, ...}, ...],
      row_count  : int,
      score      : float,
      warning    : str | None,
    }
    """
    raw_rows: list[list[Any]] = []
    resolved_sheet             = sheet_name
    warning: Optional[str]     = None

    # ── Try openpyxl first (.xlsx / .xlsm) ───────────────────────────────────
    try:
        wb = (
            openpyxl.load_workbook(file_data, data_only=True)
            if isinstance(file_data, (str, Path))
            else openpyxl.load_workbook(io.BytesIO(file_data), data_only=True)
        )
        ws              = wb[sheet_name] if sheet_name else wb.active
        resolved_sheet  = ws.title
        raw_rows        = _sheet_to_rows(ws)

    except Exception as openpyxl_exc:
        # ── Fallback: pandas (.xls, .xlsb, corrupted .xlsx) ──────────────────
        try:
            raw_rows       = _pandas_parse_excel(file_data, sheet_name)
            resolved_sheet = sheet_name or "Sheet1"
            warning = (
                f"Opened in compatibility mode (openpyxl: {openpyxl_exc}). "
                "Merged cells and some formatting may not be preserved."
            )
        except Exception as pandas_exc:
            raise ValueError(
                f"Cannot open this file. "
                f"openpyxl: {openpyxl_exc} | pandas: {pandas_exc}"
            )

    # ── Empty sheet ───────────────────────────────────────────────────────────
    if not raw_rows or all(all(_is_empty(v) for v in r) for r in raw_rows):
        return {
            "sheet_name": resolved_sheet or "Sheet1",
            "header_row": 0, "headers": [], "rows": [],
            "row_count": 0,  "score":    0.0,
            "warning": "The sheet appears to be empty.",
        }

    # ── Header detection ──────────────────────────────────────────────────────
    if force_header_row is not None:
        hdr_idx = force_header_row
        score   = _score_row(
            raw_rows[hdr_idx],
            raw_rows[hdr_idx + 1] if hdr_idx + 1 < len(raw_rows) else None,
        )
    else:
        hdr_idx, score = _detect_header_row(raw_rows)
        if score < 15.0 and warning is None:
            warning = (
                "Header detection confidence is low — the column labels may not "
                "have been detected correctly. Use 'Change Header' in the editor "
                "to fix it if needed."
            )

    # ── Column width ──────────────────────────────────────────────────────────
    raw_headers  = _trim_trailing_nones(raw_rows[hdr_idx])
    sample_rows  = raw_rows[hdr_idx + 1: hdr_idx + 50]   # sample up to 50 rows
    col_width    = _resolve_col_width(raw_headers, sample_rows)

    headers = _build_headers(raw_headers, col_width)
    rows    = _build_data_rows(raw_rows, hdr_idx, headers, col_width)

    return {
        "sheet_name": resolved_sheet,
        "header_row": hdr_idx,
        "headers":    headers,
        "rows":       rows,
        "row_count":  len(rows),
        "score":      score,
        "warning":    warning,
    }


def parse_csv(
    file_data:        Union[bytes, str, Path],
    force_header_row: Optional[int] = None,
) -> dict:
    """
    Parse a CSV file with smart header detection.
    Tries multiple encodings and delimiters automatically.
    """
    # ── Decode bytes ──────────────────────────────────────────────────────────
    text: str = ""
    if isinstance(file_data, bytes):
        for enc in CSV_ENCODINGS:
            try:
                text = file_data.decode(enc); break
            except (UnicodeDecodeError, LookupError):
                pass
        if not text:
            text = file_data.decode("latin-1", errors="replace")
    elif isinstance(file_data, Path):
        for enc in CSV_ENCODINGS:
            try:
                text = file_data.read_text(encoding=enc); break
            except (UnicodeDecodeError, LookupError, OSError):
                pass
        if not text:
            text = file_data.read_text(encoding="latin-1", errors="replace")
    else:
        text = file_data

    # ── Detect delimiter ──────────────────────────────────────────────────────
    raw_rows: Optional[list[list[Any]]] = None
    for sep in [",", ";", "\t", "|"]:
        try:
            df = pd.read_csv(
                io.StringIO(text), header=None, dtype=str,
                sep=sep, on_bad_lines="skip", engine="python",
            )
            if df.shape[1] > 1:
                raw_rows = [
                    [None if pd.isna(v) else v for v in row]
                    for row in df.values.tolist()
                ]
                break
        except Exception:
            continue

    if raw_rows is None:
        try:
            df = pd.read_csv(io.StringIO(text), header=None, dtype=str)
            raw_rows = [
                [None if pd.isna(v) else v for v in row]
                for row in df.values.tolist()
            ]
        except Exception as exc:
            raise ValueError(f"Cannot parse this CSV file: {exc}")

    if not raw_rows:
        return {
            "sheet_name": "csv", "header_row": 0, "headers": [], "rows": [],
            "row_count": 0, "score": 0.0, "warning": "The CSV file appears to be empty.",
        }

    # ── Header detection ──────────────────────────────────────────────────────
    warning: Optional[str] = None
    if force_header_row is not None:
        hdr_idx = force_header_row
        score   = _score_row(
            raw_rows[hdr_idx],
            raw_rows[hdr_idx + 1] if hdr_idx + 1 < len(raw_rows) else None,
        )
    else:
        hdr_idx, score = _detect_header_row(raw_rows)
        if score < 15.0:
            warning = (
                "Header detection confidence is low. Use 'Change Header' if "
                "the wrong row was selected as the column labels."
            )

    raw_headers = _trim_trailing_nones(raw_rows[hdr_idx])
    sample_rows = raw_rows[hdr_idx + 1: hdr_idx + 50]
    col_width   = _resolve_col_width(raw_headers, sample_rows)

    headers = _build_headers(raw_headers, col_width)
    rows    = _build_data_rows(raw_rows, hdr_idx, headers, col_width)

    return {
        "sheet_name": "csv",
        "header_row": hdr_idx,
        "headers":    headers,
        "rows":       rows,
        "row_count":  len(rows),
        "score":      score,
        "warning":    warning,
    }


def list_sheets(file_data: Union[bytes, str, Path]) -> list[str]:
    """Return all sheet names in an Excel workbook."""
    try:
        wb = (
            openpyxl.load_workbook(file_data, read_only=True)
            if isinstance(file_data, (str, Path))
            else openpyxl.load_workbook(io.BytesIO(file_data), read_only=True)
        )
        return wb.sheetnames
    except Exception:
        try:
            buf = file_data if isinstance(file_data, (str, Path)) else io.BytesIO(file_data)
            return pd.ExcelFile(buf).sheet_names
        except Exception as exc:
            raise ValueError(f"Could not read sheet names: {exc}")


def parse_pdf(file_data: bytes) -> dict:
    """
    Extract tabular data from a PDF file using pdfplumber.
    Falls back to plain-text extraction if no tables are found.
    """
    if not _HAS_PDFPLUMBER:
        return {
            "sheet_name": "PDF Content", "header_row": 0,
            "headers": ["Content"],
            "rows": [{"Content": "pdfplumber is not installed. Run: pip install pdfplumber"}],
            "row_count": 1, "score": 0.0,
            "warning": "pdfplumber package is required for PDF extraction.",
        }

    try:
        with _pdfplumber.open(io.BytesIO(file_data)) as pdf:
            # ── Try to find the first page that has a table ────────────────────
            raw_rows: Optional[list[list[Any]]] = None
            page_num = 1
            for page in pdf.pages:
                table = page.extract_table()
                if table and len(table) >= 2:
                    # Filter out all-None rows
                    raw_rows = [
                        [None if (v is None or str(v).strip() == '') else str(v).strip() for v in row]
                        for row in table
                        if any(v is not None and str(v).strip() for v in row)
                    ]
                    if len(raw_rows) >= 2:
                        break
                page_num += 1

            if raw_rows and len(raw_rows) >= 2:
                hdr_idx, score = _detect_header_row(raw_rows)
                raw_headers = _trim_trailing_nones(raw_rows[hdr_idx])
                sample = raw_rows[hdr_idx + 1: hdr_idx + 50]
                col_width = _resolve_col_width(raw_headers, sample)
                headers = _build_headers(raw_headers, col_width)
                rows = _build_data_rows(raw_rows, hdr_idx, headers, col_width)
                warning = None
                if score < 15.0:
                    warning = "Header detection confidence is low for PDF table. Use 'Change Header' to fix if needed."
                return {
                    "sheet_name": "PDF Table",
                    "header_row": hdr_idx,
                    "headers": headers,
                    "rows": rows,
                    "row_count": len(rows),
                    "score": score,
                    "warning": warning,
                }

            # ── No table found — fall back to full-text extraction ─────────────
            all_text: list[str] = []
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    all_text.extend(
                        line.strip() for line in text.splitlines() if line.strip()
                    )

            if not all_text:
                return {
                    "sheet_name": "PDF Content", "header_row": 0,
                    "headers": ["Content"],
                    "rows": [],
                    "row_count": 0, "score": 0.0,
                    "warning": "No text or tables found in this PDF.",
                }

            rows = [{"Content": line} for line in all_text]
            return {
                "sheet_name": "PDF Content",
                "header_row": 0,
                "headers": ["Content"],
                "rows": rows,
                "row_count": len(rows),
                "score": 50.0,
                "warning": "No structured table found in PDF — extracted as plain text rows.",
            }

    except Exception as exc:
        raise ValueError(f"Failed to parse PDF: {exc}") from exc


def parse_word(file_data: bytes) -> dict:
    """
    Extract tabular data from a Word .docx file using python-docx.
    Uses the first table found in the document.
    Falls back to paragraph extraction if no tables exist.
    """
    if not _HAS_DOCX:
        return {
            "sheet_name": "Word Content", "header_row": 0,
            "headers": ["Content"],
            "rows": [{"Content": "python-docx is not installed. Run: pip install python-docx"}],
            "row_count": 1, "score": 0.0,
            "warning": "python-docx package is required for Word extraction.",
        }

    try:
        doc = _docx.Document(io.BytesIO(file_data))

        if doc.tables:
            # Use the first (usually main) table in the document
            first_table = doc.tables[0]
            raw_rows: list[list[Any]] = [
                [cell.text.strip() or None for cell in row.cells]
                for row in first_table.rows
            ]
            # Remove fully blank rows
            raw_rows = [r for r in raw_rows if any(v is not None for v in r)]

            if len(raw_rows) >= 2:
                hdr_idx, score = _detect_header_row(raw_rows)
                raw_headers = _trim_trailing_nones(raw_rows[hdr_idx])
                sample = raw_rows[hdr_idx + 1: hdr_idx + 50]
                col_width = _resolve_col_width(raw_headers, sample)
                headers = _build_headers(raw_headers, col_width)
                rows = _build_data_rows(raw_rows, hdr_idx, headers, col_width)
                warning = None
                if score < 15.0:
                    warning = "Header detection confidence is low for Word table. Use 'Change Header' to fix if needed."
                if len(doc.tables) > 1:
                    warning = (warning or "") + f" Document has {len(doc.tables)} tables — only the first was imported."
                return {
                    "sheet_name": "Word Table",
                    "header_row": hdr_idx,
                    "headers": headers,
                    "rows": rows,
                    "row_count": len(rows),
                    "score": score,
                    "warning": warning.strip() if warning else None,
                }

        # ── No tables — extract paragraph text ────────────────────────────────
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        if not paragraphs:
            return {
                "sheet_name": "Word Content", "header_row": 0,
                "headers": ["Content"],
                "rows": [],
                "row_count": 0, "score": 0.0,
                "warning": "No content found in this Word document.",
            }

        rows = [{"Content": p} for p in paragraphs]
        return {
            "sheet_name": "Word Content",
            "header_row": 0,
            "headers": ["Content"],
            "rows": rows,
            "row_count": len(rows),
            "score": 50.0,
            "warning": "No table found in Word document — extracted as paragraph text rows.",
        }

    except Exception as exc:
        raise ValueError(f"Failed to parse Word document: {exc}") from exc

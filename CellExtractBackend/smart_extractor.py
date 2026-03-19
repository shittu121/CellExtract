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

The row with the highest score is chosen as the header.
Row-scanning stops after the first 30 rows to keep it fast.
"""
from __future__ import annotations

import io
import re
from pathlib import Path
from typing import Any, Optional, Union

import openpyxl
import pandas as pd

# ── constants ──────────────────────────────────────────────────────────────────

HEADER_KEYWORDS = frozenset(
    """
    id name date time year month day amount total price cost qty quantity
    count number num no code type status description note comment
    email phone address city state country zip region department
    category label tag product item order customer client user employee
    salary revenue profit loss rate percent score rank level weight height
    """.split()
)

MAX_SCAN_ROWS = 10


# ── scoring ───────────────────────────────────────────────────────────────────

def _score_row(row_vals: list[Any], next_row_vals: Optional[list[Any]], doc_width: int = 1) -> float:
    if not row_vals:
        return 0.0

    n = len(row_vals)
    non_empty = [v for v in row_vals if v is not None and str(v).strip()]
    strings   = [v for v in non_empty if isinstance(v, str)]

    # 1. text ratio (30)
    text_score = (len(strings) / n) * 30

    # 2. fill ratio (25)
    fill_score = (len(non_empty) / n) * 25

    # 3. uniqueness & diversity (20)
    # Headers must be unique. If many cells share the same value (e.g. repeated titles), it's not a header.
    n_filled = len(non_empty)
    n_unique = len(set(str(v) for v in non_empty))
    unique_score = 0.0
    if n_filled > 1:
        diversity = n_unique / n_filled
        # If less than 80% unique, start penalising
        if diversity < 0.8:
            unique_score = -20.0 # Penalty
        else:
            unique_score = 20.0
    elif n_filled == 1:
        unique_score = 5.0 # Single cell is okay but not great for a multi-column doc

    # 4. keyword match (15)
    kw_hits = sum(
        1 for v in strings
        for word in re.findall(r"[a-z]+", str(v).lower())
        if word in HEADER_KEYWORDS
    )
    keyword_score = min(15.0, kw_hits * 5)

    # 5. type-change signal (15)
    type_change_score = 0.0
    if next_row_vals:
        header_types = [type(v).__name__ for v in row_vals]
        next_types   = [type(v).__name__ for v in next_row_vals]
        diffs = sum(a != b for a, b in zip(header_types, next_types))
        type_change_score = (diffs / n) * 15

    # 6. length sweet-spot (10)
    avg_len = (
        sum(len(str(v)) for v in strings) / len(strings) if strings else 0
    )
    length_score = 10.0 if 2 <= avg_len <= 40 else 0.0

    # 7. density bias (Critical for Title-Row avoidance)
    # Compare the number of non-empty cells in this row to the document's overall width.
    # If a row has only 1 or 2 cells but the table has 10, it's a title.
    doc_density = len(non_empty) / doc_width if doc_width > 0 else 0
    if doc_density < 0.2 and doc_width > 2:
        return 0.0

    return text_score + fill_score + unique_score + keyword_score + type_change_score + length_score


def _detect_header_row(rows: list[list[Any]]) -> int:
    """Return the 0-based index of the best header candidate."""
    scan = rows[:MAX_SCAN_ROWS]
    
    # Pre-calculate document width, capping at something sane for phantom columns
    trimmed_rows = [_trim_trailing_nones(r) for r in scan]
    # Cap width to 500 so phantom wide sheets don't break density
    doc_width = min(500, max([len(r) for r in trimmed_rows])) if trimmed_rows else 1
    
    best_idx, best_score = -1, -0.1
    
    for i, trimmed_row in enumerate(trimmed_rows):
        if not trimmed_row:
            continue
            
        next_row = trimmed_rows[i + 1] if i + 1 < len(trimmed_rows) else None
        
        score = _score_row(trimmed_row, next_row, doc_width=doc_width)
        if score > best_score:
            best_score, best_idx = score, i
            
    # Fallback: If no row looks like a header (all scored 0.0), 
    # look for the first row that actually has some data.
    if best_idx == -1:
        for i, row in enumerate(scan):
            if any(v is not None and str(v).strip() for v in row):
                return i
        return 0 # Absolute fallback
        
    return best_idx


# ── parsing ───────────────────────────────────────────────────────────────────

def _clean_value(v: Any) -> Any:
    """Normalise a cell value for JSON serialisation."""
    if v is None:
        return None
    if isinstance(v, float):
        return None if str(v) in ("nan", "inf", "-inf") else v
    return v


def _expand_merged_cells(ws) -> dict[tuple[int, int], Any]:
    """
    Build a (row, col) → value map that expands merged cell ranges.
    Merged cells in openpyxl only carry a value on the top-left anchor cell;
    all other cells in the range return None.  We propagate the anchor value
    to every cell in the merged range so downstream code sees consistent data.
    """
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
    Merged cell values are expanded so every cell in a merged range
    carries the top-left anchor's value (instead of None).
    """
    merged = _expand_merged_cells(ws)
    result = []
    # Cap column width at 500 to avoid performance death on phantom columns
    for row in ws.iter_rows(max_col=500):
        cols = []
        for cell in row:
            key = (cell.row, cell.column)
            raw = merged[key] if key in merged else cell.value
            cols.append(_clean_value(raw))
        result.append(cols)
    return result


def _trim_trailing_nones(values: list[Any]) -> list[Any]:
    """Remove trailing None / empty-string entries from a list."""
    i = len(values)
    while i > 0 and (values[i - 1] is None or str(values[i - 1]).strip() == ""):
        i -= 1
    return values[:i]


def parse_excel(
    file_data: Union[bytes, str, Path],
    sheet_name: Optional[str] = None,
    force_header_row: Optional[int] = None,
) -> dict:
    """
    Parse an Excel file with smart header detection.

    Parameters
    ----------
    file_data       : raw bytes, a file path, or a Path object
    sheet_name      : sheet to parse (first sheet if None)
    force_header_row: skip detection and use this 0-based row index

    Returns
    -------
    {
      sheet_name : str,
      header_row : int,
      headers    : [str, ...],
      rows       : [{col: value, ...}, ...],
      row_count  : int,
      score      : float,
    }
    """
    if isinstance(file_data, (str, Path)):
        wb = openpyxl.load_workbook(file_data, data_only=True)
    else:
        wb = openpyxl.load_workbook(io.BytesIO(file_data), data_only=True)

    if sheet_name:
        ws = wb[sheet_name]
    else:
        ws = wb.active
        sheet_name = ws.title

    raw_rows = _sheet_to_rows(ws)

    if not raw_rows:
        return {
            "sheet_name": sheet_name,
            "header_row": 0,
            "headers":    [],
            "rows":       [],
            "row_count":  0,
            "score":      0.0,
        }

    hdr_idx = force_header_row if force_header_row is not None else _detect_header_row(raw_rows)
    score   = _score_row(raw_rows[hdr_idx], raw_rows[hdr_idx + 1] if hdr_idx + 1 < len(raw_rows) else None)

    # Build header list
    raw_headers = _trim_trailing_nones(raw_rows[hdr_idx])
    
    # NEW: Determine col_width by looking at the header AND the data rows below.
    # If the header only covers 2 columns but the data below has 10, we want 10.
    sample_rows = raw_rows[hdr_idx + 1 : hdr_idx + 20]
    max_data_width = 0
    for r in sample_rows:
        trimmed_r = _trim_trailing_nones(r)
        max_data_width = max(max_data_width, len(trimmed_r))
        
    col_width = max(len(raw_headers), max_data_width)
    
    headers: list[str] = []
    seen: dict[str, int] = {}
    for i in range(col_width):
        h = raw_headers[i] if i < len(raw_headers) else None
        label = str(h).strip() if h is not None and str(h).strip() else f"col_{i}"
        if label in seen:
            seen[label] += 1
            label = f"{label}_{seen[label]}"
        else:
            seen[label] = 0
        headers.append(label)

    # Data rows (everything after the header row, trimmed to col_width)
    data_rows = raw_rows[hdr_idx + 1 :]
    rows = []
    for row in data_rows:
        # Trim to the same width as headers to drop phantom trailing columns
        trimmed = row[:col_width]
        # Skip completely empty rows
        if all(v is None or str(v).strip() == "" for v in trimmed):
            continue
        # Pad short rows so every dict has all header keys
        padded = trimmed + [None] * max(0, col_width - len(trimmed))
        rows.append(dict(zip(headers, padded)))

    # Validation: If we are not forced AND the detection is extremely poor,
    # it's likely we caught a Title row or decorative row.
    if force_header_row is None and score < 15.0:
        raise ValueError(
            "The system could not definitively detect your table headers. "
            "Please clean your data to ensure headers start near the top, "
            "or manually enter the 'Header Starts at Row' number below."
        )

    return {
        "sheet_name": sheet_name,
        "header_row": hdr_idx,
        "headers":    headers,
        "rows":       rows,
        "row_count":  len(rows),
        "score":      round(score, 2),
    }


def parse_csv(
    file_data: Union[bytes, str, Path],
    force_header_row: Optional[int] = None,
) -> dict:
    """
    Parse a CSV file with smart header detection.
    Uses the same scoring algorithm, falling back to pandas.
    """
    if isinstance(file_data, bytes):
        text = file_data.decode("utf-8", errors="replace")
    elif isinstance(file_data, Path):
        text = file_data.read_text(encoding="utf-8", errors="replace")
    else:
        text = file_data  # already a string path or content

    # Read all rows without assuming a header
    df_raw = pd.read_csv(io.StringIO(text), header=None, dtype=str)
    raw_rows = [
        [None if pd.isna(v) else v for v in row]
        for row in df_raw.values.tolist()
    ]

    if not raw_rows:
        return {
            "sheet_name": "csv",
            "header_row": 0,
            "headers":    [],
            "rows":       [],
            "row_count":  0,
            "score":      0.0,
        }

    hdr_idx = force_header_row if force_header_row is not None else _detect_header_row(raw_rows)
    score   = _score_row(raw_rows[hdr_idx], raw_rows[hdr_idx + 1] if hdr_idx + 1 < len(raw_rows) else None)

    # Build header list
    raw_headers = _trim_trailing_nones(raw_rows[hdr_idx])
    
    # NEW: Determine col_width by looking at the header AND the data rows below
    sample_rows = raw_rows[hdr_idx + 1 : hdr_idx + 20]
    max_data_width = 0
    for r in sample_rows:
        trimmed_r = _trim_trailing_nones(r)
        max_data_width = max(max_data_width, len(trimmed_r))
        
    col_width = max(len(raw_headers), max_data_width)
    
    headers: list[str] = []
    seen: dict[str, int] = {}
    for i in range(col_width):
        h = raw_headers[i] if i < len(raw_headers) else None
        label = str(h).strip() if h is not None and str(h).strip() else f"col_{i}"
        if label in seen:
            seen[label] += 1
            label = f"{label}_{seen[label]}"
        else:
            seen[label] = 0
        headers.append(label)

    # Data rows
    data_rows = raw_rows[hdr_idx + 1 :]
    rows = []
    for row in data_rows:
        trimmed = row[:col_width]
        if all(v is None or str(v).strip() == "" for v in trimmed):
            continue
        padded = trimmed + [None] * max(0, col_width - len(trimmed))
        rows.append(dict(zip(headers, padded)))

    # Validation
    if force_header_row is None and score < 15.0:
        raise ValueError(
            "The system could not definitively detect your table headers. "
            "Please clean your data to ensure headers start near the top, "
            "or manually enter the 'Header Starts at Row' number below."
        )

    return {
        "sheet_name": "csv",
        "header_row": hdr_idx,
        "headers":    headers,
        "rows":       rows,
        "row_count":  len(rows),
        "score":      round(score, 2),
    }


def list_sheets(file_data: Union[bytes, str, Path]) -> list[str]:
    """Return all sheet names in an Excel workbook."""
    if isinstance(file_data, (str, Path)):
        wb = openpyxl.load_workbook(file_data, read_only=True)
    else:
        wb = openpyxl.load_workbook(io.BytesIO(file_data), read_only=True)
    return wb.sheetnames


def parse_pdf(file_data: bytes) -> dict:
    """Placeholder for PDF extraction."""
    return {
        "sheet_name": "PDF Content",
        "header_row": 0,
        "headers":    ["Content"],
        "rows":       [{"Content": "PDF extraction not fully implemented yet."}],
        "row_count":  1,
        "score":      100.0,
    }


def parse_word(file_data: bytes) -> dict:
    """Placeholder for Word extraction."""
    return {
        "sheet_name": "Word Content",
        "header_row": 0,
        "headers":    ["Content"],
        "rows":       [{"Content": "Word extraction not fully implemented yet."}],
        "row_count":  1,
        "score":      100.0,
    }

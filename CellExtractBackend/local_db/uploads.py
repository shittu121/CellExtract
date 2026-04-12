"""
uploads.py – Upload-level CRUD operations.

Public API
──────────
  save_upload        Create a new upload record from parsed file data.
  get_upload         Fetch a single upload by ID.
  upload_exists      Check for filename + sheet_name duplicate.
  list_uploads       Paginated list of upload summaries.
  delete_upload      Remove an upload record and its Parquet file.
  search_uploads     Full-text search over filename / sheet_name / category.
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from typing import Optional

import pandas as pd

from ._connection import _connect, _parquet_path, _row_to_dict
from ._storage import _save_parquet


# ── helpers ───────────────────────────────────────────────────────────────────

def _clean_header(h: str) -> str:
    h = str(h).strip()
    h = re.sub(r"[^a-zA-Z0-9]", "_", h)
    if h and h[0].isdigit():
        h = "col_" + h
    return h or "unnamed"


# ── public functions ──────────────────────────────────────────────────────────

def save_upload(
    user_id:    str,
    filename:   str,
    category:   str,
    sheet_name: str,
    header_row: int,
    headers:    list[str],
    rows:       list[dict],
    meta:       Optional[dict] = None,
) -> dict:
    """Persist a parsed sheet and return the saved record (without row data)."""
    clean_headers = [_clean_header(h) for h in headers]
    header_map = dict(zip(headers, clean_headers))

    df = pd.DataFrame(rows) if rows else pd.DataFrame(columns=headers)
    df = df.rename(columns=header_map)
    df = df.astype(str)
    df.replace("None", "", inplace=True)
    df.replace("nan",  "", inplace=True)

    with _connect(user_id) as conn:
        cur = conn.execute(
            """
            INSERT INTO excel_uploads
              (filename, category, sheet_name, header_row, headers, rows,
               row_count, uploaded_at, meta)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                filename,
                category,
                sheet_name,
                header_row,
                json.dumps(clean_headers, ensure_ascii=False),
                "[]",   # Parquet is primary storage
                len(df),
                datetime.now(timezone.utc).isoformat(),
                json.dumps(meta or {}, ensure_ascii=False),
            ),
        )
        record_id = cur.lastrowid

    parquet_ok = _save_parquet(user_id, int(record_id), clean_headers, df)
    if not parquet_ok:
        rows_json = json.dumps(df.to_dict(orient="records"), ensure_ascii=False)
        with _connect(user_id) as conn:
            conn.execute(
                "UPDATE excel_uploads SET rows = ? WHERE id = ?",
                (rows_json, record_id),
            )

    return get_upload(user_id, record_id, include_rows=False)


def get_upload(
    user_id:      str,
    upload_id:    int,
    include_rows: bool = True,
) -> Optional[dict]:
    """Return a single upload record or None."""
    with _connect(user_id) as conn:
        row = conn.execute(
            "SELECT * FROM excel_uploads WHERE id = ?", (upload_id,)
        ).fetchone()
    return _row_to_dict(row, include_rows=include_rows) if row else None


def upload_exists(user_id: str, filename: str, sheet_name: str) -> bool:
    """Return True if an upload with this filename + sheet already exists."""
    with _connect(user_id) as conn:
        row = conn.execute(
            "SELECT 1 FROM excel_uploads WHERE filename = ? AND sheet_name = ?",
            (filename, sheet_name),
        ).fetchone()
    return row is not None


def list_uploads(
    user_id:   str,
    page:      int = 1,
    page_size: int = 20,
) -> dict:
    """Return a paginated list of upload summaries (no row data)."""
    offset = (page - 1) * page_size
    with _connect(user_id) as conn:
        total = conn.execute("SELECT COUNT(*) FROM excel_uploads").fetchone()[0]
        rows = conn.execute(
            """
            SELECT id, filename, category, sheet_name, header_row,
                   headers, row_count, uploaded_at, meta
            FROM   excel_uploads
            ORDER  BY id DESC
            LIMIT  ? OFFSET ?
            """,
            (page_size, offset),
        ).fetchall()

    return {
        "items":     [_row_to_dict(r, include_rows=False) for r in rows],
        "total":     total,
        "page":      page,
        "page_size": page_size,
        "pages":     max(1, -(-total // page_size)),
    }


def delete_upload(user_id: str, upload_id: int) -> bool:
    """Delete an upload record and its associated Parquet file."""
    parquet_file = _parquet_path(user_id, upload_id)
    if parquet_file.exists():
        try:
            parquet_file.unlink()
        except Exception:
            pass

    with _connect(user_id) as conn:
        res = conn.execute(
            "DELETE FROM excel_uploads WHERE id = ?", (upload_id,)
        )
        return res.rowcount > 0


def search_uploads(
    user_id:   str,
    query:     str,
    page:      int = 1,
    page_size: int = 20,
) -> dict:
    """Full-text search across filename, sheet_name, and category."""
    q = f"%{query}%"
    with _connect(user_id) as conn:
        total = conn.execute(
            "SELECT COUNT(*) FROM excel_uploads WHERE filename LIKE ? OR sheet_name LIKE ?",
            (q, q),
        ).fetchone()[0]
        rows = conn.execute(
            """
            SELECT id, filename, category, sheet_name, header_row,
                   headers, row_count, uploaded_at, meta
            FROM   excel_uploads
            WHERE  filename LIKE ? OR sheet_name LIKE ? OR category LIKE ?
            ORDER  BY id DESC
            LIMIT  ? OFFSET ?
            """,
            (q, q, q, page_size, (page - 1) * page_size),
        ).fetchall()

    items = []
    for r in rows:
        d = dict(r)
        d["headers"] = json.loads(d["headers"])
        d["meta"]    = json.loads(d["meta"])
        items.append(d)

    return {
        "items":     items,
        "total":     total,
        "page":      page,
        "page_size": page_size,
        "pages":     max(1, -(-total // page_size)),
    }

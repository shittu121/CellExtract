"""
rows.py – Row-level read / write operations.

Public API
──────────
  get_upload_rows     Paginated row fetch with optional column filters.
  update_upload_row   Overwrite a single row by its 0-based index.
  delete_upload_row   Remove a single row by its 0-based index.
  append_rows         Add one or more rows to an existing upload.
  promote_header      Promote a data row to become the column headers.
"""
from __future__ import annotations

import json
import re
from typing import Any, Optional

import duckdb

from ._connection import _connect, _parquet_path
from ._storage import _save_parquet, _fetch_all_rows
from .uploads import get_upload


def get_upload_rows(
    user_id:   str,
    upload_id: int,
    page:      int = 1,
    page_size: int = 100,
    filters:   Optional[dict[str, Any]] = None,
) -> dict:
    """
    Return paginated rows for an upload.

    Uses DuckDB + Parquet for performance on large files; falls back to
    SQLite JSON for legacy uploads or Parquet failures.
    """
    upload = get_upload(user_id, upload_id, include_rows=False)
    if upload is None:
        return {}

    parquet_file = _parquet_path(user_id, upload_id)

    # ── Legacy / fallback path ────────────────────────────────────────────────
    if not parquet_file.exists():
        upload_full = get_upload(user_id, upload_id, include_rows=True)
        all_rows: list[dict] = upload_full.get("rows", [])
        if filters:
            all_rows = [
                r for r in all_rows
                if all(str(r.get(k, "")).lower() == str(v).lower() for k, v in filters.items())
            ]
        total = len(all_rows)
        start = (page - 1) * page_size
        return {
            "upload_id": upload_id,
            "headers":   upload["headers"],
            "rows":      all_rows[start: start + page_size],
            "total":     total,
            "page":      page,
            "page_size": page_size,
            "pages":     max(1, -(-total // page_size)),
        }

    # ── Modern path (DuckDB on Parquet) ───────────────────────────────────────
    con = None
    try:
        p_str = str(parquet_file).replace("\\", "/")
        base_query = f"FROM read_parquet('{p_str}')"

        where_clauses = []
        if filters:
            for k, v in filters.items():
                safe_val = str(v).replace("'", "''")
                safe_col = str(k).replace('"', '""')
                where_clauses.append(
                    f"lower(CAST(\"{safe_col}\" AS VARCHAR)) = lower('{safe_val}')"
                )
        if where_clauses:
            base_query += " WHERE " + " AND ".join(where_clauses)

        con = duckdb.connect()
        total = con.execute(f"SELECT COUNT(*) {base_query}").fetchone()[0]

        offset = (page - 1) * page_size
        paged = con.execute(
            f"SELECT * {base_query} LIMIT {page_size} OFFSET {offset}"
        ).df().to_dict(orient="records")

        return {
            "upload_id": upload_id,
            "headers":   upload["headers"],
            "rows":      paged,
            "total":     total,
            "page":      page,
            "page_size": page_size,
            "pages":     max(1, -(-total // page_size)),
        }
    except Exception as exc:
        print(f"DEBUG: DuckDB retrieval failed ({exc}). Falling back to JSON.")
        all_rows = upload.get("rows", [])
        total = len(all_rows)
        start = (page - 1) * page_size
        return {
            "upload_id": upload_id,
            "headers":   upload["headers"],
            "rows":      all_rows[start: start + page_size],
            "total":     total,
            "page":      page,
            "page_size": page_size,
            "pages":     max(1, -(-total // page_size)),
        }
    finally:
        if con:
            try:
                con.close()
            except Exception:
                pass


def update_upload_row(
    user_id:     str,
    upload_id:   int,
    row_index:   int,
    updated_row: dict,
) -> bool:
    """Overwrite a single row (0-based index) and re-save Parquet."""
    rows = _fetch_all_rows(user_id, upload_id)
    if not rows or row_index < 0 or row_index >= len(rows):
        return False

    rows[row_index] = updated_row
    upload = get_upload(user_id, upload_id, include_rows=False)

    parquet_ok = _save_parquet(user_id, upload_id, upload["headers"], rows)
    rows_val = "[]" if parquet_ok else json.dumps(rows, ensure_ascii=False)
    with _connect(user_id) as conn:
        conn.execute(
            "UPDATE excel_uploads SET rows = ? WHERE id = ?",
            (rows_val, upload_id),
        )
    return True


def delete_upload_row(user_id: str, upload_id: int, row_index: int) -> bool:
    """Remove a single row (0-based index) and re-save Parquet."""
    rows = _fetch_all_rows(user_id, upload_id)
    if not rows or row_index < 0 or row_index >= len(rows):
        return False

    rows.pop(row_index)
    upload = get_upload(user_id, upload_id, include_rows=False)

    parquet_ok = _save_parquet(user_id, upload_id, upload["headers"], rows)
    rows_val = "[]" if parquet_ok else json.dumps(rows, ensure_ascii=False)
    with _connect(user_id) as conn:
        conn.execute(
            "UPDATE excel_uploads SET rows = ?, row_count = ? WHERE id = ?",
            (rows_val, len(rows), upload_id),
        )
    return True


def append_rows(user_id: str, upload_id: int, new_rows: list[dict]) -> dict:
    """
    Append one or more rows to an existing upload.

    Unknown keys in new_rows are ignored; missing keys default to ''.
    """
    upload = get_upload(user_id, upload_id, include_rows=False)
    if not upload:
        raise ValueError("Upload not found.")
    headers: list[str] = upload["headers"]

    normalized = [
        {h: str(row.get(h) or "") for h in headers}
        for row in new_rows
    ]

    existing  = _fetch_all_rows(user_id, upload_id)
    all_rows  = existing + normalized

    parquet_ok = _save_parquet(user_id, upload_id, headers, all_rows)
    rows_val = "[]" if parquet_ok else json.dumps(all_rows, ensure_ascii=False)
    with _connect(user_id) as conn:
        conn.execute(
            "UPDATE excel_uploads SET rows = ?, row_count = ? WHERE id = ?",
            (rows_val, len(all_rows), upload_id),
        )
    return {"appended": len(normalized), "total": len(all_rows)}


def promote_header(user_id: str, upload_id: int, row_index: int) -> dict:
    """
    Promote a data row to become the column headers.
    All rows before `row_index` (inclusive) are discarded.
    """
    all_rows = _fetch_all_rows(user_id, upload_id)
    if not all_rows or row_index < 0 or row_index >= len(all_rows):
        raise ValueError("Invalid row index or no rows found.")

    upload = get_upload(user_id, upload_id, include_rows=False)
    if not upload:
        raise ValueError("Upload record not found.")

    old_headers       = upload["headers"]
    header_row_values = all_rows[row_index]

    def _clean(h: str) -> str:
        h = str(h).strip()
        h = re.sub(r"[^a-zA-Z0-9]", "_", h)
        return h if h and not h[0].isdigit() else f"col_{h}"

    new_raw_headers = [header_row_values.get(h, f"col_{i}") for i, h in enumerate(old_headers)]
    new_headers     = [_clean(h) for h in new_raw_headers]

    new_data_rows = [
        dict(zip(new_headers, [r.get(h) for h in old_headers]))
        for r in all_rows[row_index + 1:]
    ]

    with _connect(user_id) as conn:
        conn.execute(
            """
            UPDATE excel_uploads
            SET headers = ?, rows = ?, row_count = ?, header_row = ?
            WHERE id = ?
            """,
            (json.dumps(new_headers), "[]", len(new_data_rows), row_index, upload_id),
        )

    _save_parquet(user_id, upload_id, new_headers, new_data_rows)
    return {"headers": new_headers, "row_count": len(new_data_rows)}

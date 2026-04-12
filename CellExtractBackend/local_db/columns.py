"""
columns.py – Column-level operations.

Public API
──────────
  rename_header      Rename a column and propagate to all row dicts.
  delete_column      Remove a column from headers and all row dicts.
  clear_column_data  Set every value in a column to ''.
  save_column_types  Persist a {col: type} mapping in upload meta.
"""
from __future__ import annotations

import json
import re

from ._connection import _connect
from ._storage import _save_parquet, _fetch_all_rows
from .uploads import get_upload


def _clean_col(h: str) -> str:
    h = str(h).strip()
    h = re.sub(r"[^a-zA-Z0-9]", "_", h)
    return h if h and not h[0].isdigit() else f"col_{h}"


def rename_header(
    user_id:     str,
    upload_id:   int,
    old_col:     str,
    new_col_raw: str,
) -> dict:
    """
    Rename `old_col` to a sanitised version of `new_col_raw`.

    Returns { headers, old_col, new_col }.
    Raises ValueError on invalid input or name conflict.
    """
    upload = get_upload(user_id, upload_id, include_rows=False)
    if not upload:
        raise ValueError("Upload not found.")

    headers: list[str] = upload["headers"]
    if old_col not in headers:
        raise ValueError(f"Column '{old_col}' not found.")

    new_col = _clean_col(new_col_raw)
    if not new_col:
        raise ValueError("Invalid column name.")
    if new_col == old_col:
        return {"headers": headers, "old_col": old_col, "new_col": old_col}
    if new_col in headers:
        raise ValueError(f"A column named '{new_col}' already exists.")

    new_headers  = [new_col if h == old_col else h for h in headers]
    all_rows     = _fetch_all_rows(user_id, upload_id)
    renamed_rows = [
        {(new_col if k == old_col else k): v for k, v in row.items()}
        for row in all_rows
    ]

    parquet_ok = _save_parquet(user_id, upload_id, new_headers, renamed_rows)
    rows_val   = "[]" if parquet_ok else json.dumps(renamed_rows, ensure_ascii=False)

    with _connect(user_id) as conn:
        conn.execute(
            "UPDATE excel_uploads SET headers = ?, rows = ? WHERE id = ?",
            (json.dumps(new_headers, ensure_ascii=False), rows_val, upload_id),
        )

    return {"headers": new_headers, "old_col": old_col, "new_col": new_col}


def delete_column(user_id: str, upload_id: int, col: str) -> dict:
    """
    Drop `col` from the headers list and remove its key from every row.

    Returns { deleted_col, headers, row_count }.
    Raises ValueError if the upload or column is not found.
    """
    upload = get_upload(user_id, upload_id, include_rows=False)
    if not upload:
        raise ValueError("Upload not found.")
    headers: list[str] = upload["headers"]
    if col not in headers:
        raise ValueError(f"Column '{col}' not found in this upload.")

    new_headers = [h for h in headers if h != col]
    rows        = _fetch_all_rows(user_id, upload_id)
    new_rows    = [{k: v for k, v in row.items() if k != col} for row in rows]

    parquet_ok = _save_parquet(user_id, upload_id, new_headers, new_rows)
    rows_val   = "[]" if parquet_ok else json.dumps(new_rows, ensure_ascii=False)
    with _connect(user_id) as conn:
        conn.execute(
            "UPDATE excel_uploads SET headers = ?, rows = ? WHERE id = ?",
            (json.dumps(new_headers, ensure_ascii=False), rows_val, upload_id),
        )
    return {"deleted_col": col, "headers": new_headers, "row_count": len(new_rows)}


def clear_column_data(user_id: str, upload_id: int, col: str) -> dict:
    """
    Set every value in `col` to '' without removing the column itself.

    Returns { cleared, row_count }.
    Raises ValueError if the upload or column is not found.
    """
    upload = get_upload(user_id, upload_id, include_rows=False)
    if not upload:
        raise ValueError("Upload not found.")
    if col not in upload["headers"]:
        raise ValueError(f"Column '{col}' not found in this upload.")

    rows = _fetch_all_rows(user_id, upload_id)
    for row in rows:
        if col in row:
            row[col] = ""

    parquet_ok = _save_parquet(user_id, upload_id, upload["headers"], rows)
    rows_val   = "[]" if parquet_ok else json.dumps(rows, ensure_ascii=False)
    with _connect(user_id) as conn:
        conn.execute(
            "UPDATE excel_uploads SET rows = ? WHERE id = ?",
            (rows_val, upload_id),
        )
    return {"cleared": col, "row_count": len(rows)}


def save_column_types(user_id: str, upload_id: int, types: dict) -> dict:
    """
    Persist a {col_name: type_string} mapping into the upload's meta JSON.

    Valid type values: 'text' | 'integer' | 'decimal' | 'date'
    Raises ValueError if the upload is not found.
    """
    upload = get_upload(user_id, upload_id, include_rows=False)
    if not upload:
        raise ValueError("Upload not found.")

    meta = upload.get("meta") or {}
    meta["column_types"] = types
    with _connect(user_id) as conn:
        conn.execute(
            "UPDATE excel_uploads SET meta = ? WHERE id = ?",
            (json.dumps(meta, ensure_ascii=False), upload_id),
        )
    return types

"""
datasets.py – Create brand-new datasets from scratch (no file upload required).

Public API
──────────
  create_dataset   Build an upload record from user-defined columns + optional rows.
"""
from __future__ import annotations

import re

from .uploads import save_upload


def _clean(h: str) -> str:
    h = str(h).strip()
    h = re.sub(r"[^a-zA-Z0-9]", "_", h)
    return h if h and not h[0].isdigit() else f"col_{h}"


def create_dataset(
    user_id:  str,
    name:     str,
    category: str,
    headers:  list[str],
    rows:     list[dict],
) -> dict:
    """
    Create a new upload from user-defined columns and optional initial rows.

    `name` is used as the filename; sheet_name is fixed to 'Manual'.
    Column names are sanitised for Parquet/DuckDB compatibility.
    Returns the saved upload record (without row data).
    """
    clean_headers = [_clean(h) or f"col_{i}" for i, h in enumerate(headers)]
    header_map    = dict(zip(headers, clean_headers))

    normalized = [
        {ch: str(row.get(oh) or "") for oh, ch in header_map.items()}
        for row in rows
    ]

    return save_upload(
        user_id    = user_id,
        filename   = name if name.endswith(".csv") else name,
        category   = category or "Manual",
        sheet_name = "Manual",
        header_row = 0,
        headers    = list(header_map.keys()),   # save_upload will clean them
        rows       = normalized,
        meta       = {"source": "manual"},
    )

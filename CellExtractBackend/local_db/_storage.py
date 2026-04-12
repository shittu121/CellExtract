"""
_storage.py – Parquet / DuckDB read-write helpers.

Responsibilities
────────────────
  • Write a list of row dicts (or a DataFrame) to a per-upload Parquet file.
  • Read all rows from Parquet (with SQLite JSON as fallback).
  • Validate the Parquet file after writing.
"""
from __future__ import annotations

from typing import Union

import duckdb
import pandas as pd

from ._connection import _parquet_path


def _save_parquet(
    user_id: str,
    upload_id: int,
    headers: list[str],
    data: Union[pd.DataFrame, list[dict]],
) -> bool:
    """
    Persist `data` as a Parquet file.

    Returns True on success, False on any error (caller decides fallback).
    On failure, any partially-written file is removed.
    """
    parquet_path = _parquet_path(user_id, upload_id)
    try:
        df = data if isinstance(data, pd.DataFrame) else pd.DataFrame(data)

        # Normalise to plain strings — keeps DuckDB schema stable across writes
        df = df.astype(str)
        df.replace("None", "", inplace=True)
        df.replace("nan",  "", inplace=True)

        df.to_parquet(parquet_path, engine="pyarrow", compression="snappy", index=False)

        # Quick read-back validation
        p_str = str(parquet_path).replace("\\", "/")
        con = duckdb.connect()
        con.execute(f"SELECT COUNT(*) FROM read_parquet('{p_str}')").fetchone()
        con.close()
        return True

    except Exception as exc:
        print(f"DEBUG: Parquet save failed for upload {upload_id}: {exc}")
        if parquet_path.exists():
            try:
                parquet_path.unlink()
            except Exception:
                pass
        return False


def _fetch_all_rows(user_id: str, upload_id: int) -> list[dict]:
    """
    Return all rows for an upload.

    Tries Parquet/DuckDB first; falls back to SQLite JSON if Parquet is absent
    or corrupt.  Imports get_upload lazily to avoid a circular dependency.
    """
    parquet_file = _parquet_path(user_id, upload_id)
    if parquet_file.exists():
        try:
            p_str = str(parquet_file).replace("\\", "/")
            df = duckdb.query(f"SELECT * FROM read_parquet('{p_str}')").to_df()
            return df.to_dict(orient="records")
        except Exception as exc:
            print(f"DEBUG: DuckDB fetch failed for upload {upload_id}: {exc}")

    # Circular-import-safe: import at call time
    from .uploads import get_upload
    upload = get_upload(user_id, upload_id, include_rows=True)
    return upload.get("rows", []) if upload else []

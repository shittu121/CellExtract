"""
local_db.py – Per-user SQLite database for Excel uploads.

Each user has their own file: <LOCAL_DB_DIR>/<user_id>.db

Schema
──────
  excel_uploads
    id           INTEGER  PRIMARY KEY AUTOINCREMENT
    filename     TEXT     -- original file name
    sheet_name   TEXT     -- sheet that was parsed
    header_row   INTEGER  -- 0-based index of detected header row
    headers      TEXT     -- JSON list of column names
    rows         TEXT     -- JSON list of row objects  [{col: value, ...}, ...]
    row_count    INTEGER
    uploaded_at  TEXT     -- ISO-8601 UTC timestamp
    meta         TEXT     -- JSON dict with any extra info
"""
from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional, Union

import pandas as pd
import duckdb

from config import LOCAL_DB_DIR


# ── connection helpers ─────────────────────────────────────────────────────────

def _db_path(user_id: str) -> Path:
    return LOCAL_DB_DIR / f"{user_id}.db"

def _parquet_path(user_id: str, upload_id: int) -> Path:
    return LOCAL_DB_DIR / f"{user_id}_{upload_id}.parquet"


@contextmanager
def _connect(user_id: str):
    conn = sqlite3.connect(_db_path(user_id))
    conn.row_factory = sqlite3.Row
    try:
        _ensure_schema(conn)
        yield conn
        conn.commit()
    finally:
        conn.close()


def _ensure_schema(conn: sqlite3.Connection) -> None:
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS excel_uploads (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            filename    TEXT    NOT NULL,
            category    TEXT    NOT NULL DEFAULT 'Excel',
            sheet_name  TEXT    NOT NULL,
            header_row  INTEGER NOT NULL,
            headers     TEXT    NOT NULL,   -- JSON
            rows        TEXT    NOT NULL,   -- JSON
            row_count   INTEGER NOT NULL,
            uploaded_at TEXT    NOT NULL,
            meta        TEXT    NOT NULL DEFAULT '{}'
        );
        CREATE INDEX IF NOT EXISTS idx_filename ON excel_uploads (filename);
        CREATE INDEX IF NOT EXISTS idx_uploaded_at ON excel_uploads (uploaded_at);
    """)
    # Check if category column exists before adding to avoid OperationalError
    cols = [col[1] for col in conn.execute("PRAGMA table_info(excel_uploads)").fetchall()]
    if "category" not in cols:
        conn.execute("ALTER TABLE excel_uploads ADD COLUMN category TEXT NOT NULL DEFAULT 'Excel'")
        conn.commit()
    
    # Safe to create index now that the column definitely exists
    conn.execute("CREATE INDEX IF NOT EXISTS idx_category ON excel_uploads (category);")


# ── serialisation ──────────────────────────────────────────────────────────────

def _row_to_dict(row: sqlite3.Row, include_rows: bool = True) -> dict:
    d = dict(row)
    d["headers"] = json.loads(d["headers"])
    if include_rows:
        try:
            d["rows"] = json.loads(d["rows"])
        except:
            d["rows"] = []
    else:
        d["rows"] = [] # Clear it to save memory if not requested
    d["meta"]    = json.loads(d["meta"])
    return d


# ── public API ─────────────────────────────────────────────────────────────────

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
    """Persist a parsed Excel sheet and return the saved record."""
    # Sanitize headers for Parquet/DuckDB compatibility
    import re
    def _clean_header(h):
        h = str(h).strip()
        h = re.sub(r'[^a-zA-Z0-9]', '_', h)
        if h and h[0].isdigit():
            h = 'col_' + h
        return h or 'unnamed'

    # Map original rows to sanitized headers using Pandas for speed
    clean_headers = [_clean_header(h) for h in headers]
    
    # Use Pandas for header mapping - it's 100x faster than a Python dict loop
    # for files with many columns
    df = pd.DataFrame(rows) if rows else pd.DataFrame(columns=headers)
    
    # Rename columns to their sanitized versions
    header_map = dict(zip(headers, clean_headers))
    df = df.rename(columns=header_map)
    
    # Force all columns to strings to avoid DuckDB schema conflicts
    df = df.astype(str)
    df.replace("None", "", inplace=True) 
    df.replace("nan", "", inplace=True)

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
                "[]",  # DuckDB is primary
                len(df),
                datetime.now(timezone.utc).isoformat(),
                json.dumps(meta or {}, ensure_ascii=False),
            ),
        )
        record_id = cur.lastrowid

    # Save to Parquet
    success = _save_parquet(user_id, int(record_id), clean_headers, df)
    if not success:
        # Fallback to SQLite JSON
        rows_json = json.dumps(df.to_dict(orient="records"), ensure_ascii=False)
        with _connect(user_id) as conn:
            conn.execute("UPDATE excel_uploads SET rows = ? WHERE id = ?", (rows_json, record_id))

    return get_upload(user_id, record_id, include_rows=False)


def _save_parquet(user_id: str, upload_id: int, headers: list[str], data: Union[pd.DataFrame, list[dict]]) -> bool:
    """Helper to save/validate Parquet file."""
    parquet_path = _parquet_path(user_id, upload_id)
    try:
        if isinstance(data, list):
            df = pd.DataFrame(data)
        else:
            df = data
            
        # Ensure parity with cleanup logic
        df = df.astype(str)
        df.replace("None", "", inplace=True)
        df.replace("nan", "", inplace=True)

        df.to_parquet(parquet_path, engine='pyarrow', compression='snappy', index=False)
        
        # Validate
        test_con = duckdb.connect()
        p_str = str(parquet_path).replace("\\", "/")
        test_con.execute(f"SELECT COUNT(*) FROM read_parquet('{p_str}')").fetchone()
        test_con.close()
        return True
    except Exception as e:
        print(f"DEBUG: Parquet save failed for {upload_id}: {e}")
        if parquet_path.exists():
            try: parquet_path.unlink()
            except: pass
        return False


def _fetch_all_rows(user_id: str, upload_id: int) -> list[dict]:
    """Fetch all rows from either DuckDB or SQLite JSON."""
    parquet_file = _parquet_path(user_id, upload_id)
    if parquet_file.exists():
        try:
            p_str = str(parquet_file).replace("\\", "/")
            df = duckdb.query(f"SELECT * FROM read_parquet('{p_str}')").to_df()
            return df.to_dict(orient="records")
        except Exception as e:
            print(f"DEBUG: DuckDB fetch failed: {e}")
            
    # Fallback to SQLite
    upload = get_upload(user_id, upload_id, include_rows=True)
    return upload.get("rows", []) if upload else []


def get_upload(user_id: str, upload_id: int, include_rows: bool = True) -> Optional[dict]:
    """Return a single upload record or None."""
    with _connect(user_id) as conn:
        row = conn.execute(
            "SELECT * FROM excel_uploads WHERE id = ?", (upload_id,)
        ).fetchone()
    return _row_to_dict(row, include_rows=include_rows) if row else None


def upload_exists(user_id: str, filename: str, sheet_name: str) -> bool:
    """Return True if an upload with the exact filename and sheet_name exists."""
    with _connect(user_id) as conn:
        row = conn.execute(
            "SELECT 1 FROM excel_uploads WHERE filename = ? AND sheet_name = ?",
            (filename, sheet_name)
        ).fetchone()
    return row is not None



def list_uploads(
    user_id: str,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Return paginated list of upload summaries (without row data)."""
    offset = (page - 1) * page_size
    with _connect(user_id) as conn:
        total = conn.execute(
            "SELECT COUNT(*) FROM excel_uploads"
        ).fetchone()[0]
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

    items = []
    for r in rows:
        d = _row_to_dict(r, include_rows=False)
        items.append(d)

    return {
        "items":     items,
        "total":     total,
        "page":      page,
        "page_size": page_size,
        "pages":     max(1, -(-total // page_size)),  # ceiling division
    }


def get_upload_rows(
    user_id:   str,
    upload_id: int,
    page:      int = 1,
    page_size: int = 100,
    filters:   Optional[dict[str, Any]] = None,
) -> dict:
    """
    Return paginated rows for an upload.
    Uses DuckDB + Parquet for blazing fast, low-memory performance on large files.
    """
    # Fetch only metadata (no rows) to save memory
    upload = get_upload(user_id, upload_id, include_rows=False)
    if upload is None:
        return {}

    parquet_file = _parquet_path(user_id, upload_id)
    
    # ── Legacy mode ── (for uploads made before DuckDB refactor or failed parquets)
    if not parquet_file.exists():
        # Only now load the full object if we truly need the JSON rows
        upload_full = get_upload(user_id, upload_id, include_rows=True)
        all_rows: list[dict] = upload_full.get("rows", [])
        if filters:
            def _matches(row: dict) -> bool:
                return all(str(row.get(k, "")).lower() == str(v).lower() for k, v in filters.items())
            all_rows = [r for r in all_rows if _matches(r)]

        total = len(all_rows)
        start = (page - 1) * page_size
        return {
            "upload_id": upload_id,
            "headers":   upload["headers"],
            "rows":      all_rows[start : start + page_size],
            "total":     total,
            "page":      page,
            "page_size": page_size,
            "pages":     max(1, -(-total // page_size)),
        }

    # ── Modern mode ── (DuckDB on Parquet)
    con = None
    try:
        p_path_str = str(parquet_file).replace("\\", "/") # duckdb prefers forward slashes
        base_query = f"FROM read_parquet('{p_path_str}')"
        where_clauses = []
        
        # Build filter logic safely
        if filters:
            for k, v in filters.items():
                filter_val = str(v).replace("'", "''") 
                col_name = str(k).replace('"', '""')
                where_clauses.append(f"lower(CAST(\"{col_name}\" AS VARCHAR)) = lower('{filter_val}')")
                
        if where_clauses:
            base_query += " WHERE " + " AND ".join(where_clauses)
            
        con = duckdb.connect()
        # Execute count
        total = con.execute(f"SELECT COUNT(*) {base_query}").fetchone()[0]
        
        # Execute paginated fetch
        offset = (page - 1) * page_size
        query = f"SELECT * {base_query} LIMIT {page_size} OFFSET {offset}"
        
        # Return as list of dictionaries
        df_result = con.execute(query).df()
        paged = df_result.to_dict(orient="records")

        return {
            "upload_id": upload_id,
            "headers":   upload["headers"],
            "rows":      paged,
            "total":     total,
            "page":      page,
            "page_size": page_size,
            "pages":     max(1, -(-total // page_size)),
        }
    except Exception as e:
        print(f"DEBUG: DuckDB retrieval failed ({e}). Falling back to legacy JSON mode.")
        all_rows: list[dict] = upload.get("rows", [])
        if filters:
            def _matches(row: dict) -> bool:
                return all(str(row.get(k, "")).lower() == str(v).lower() for k, v in filters.items())
            all_rows = [r for r in all_rows if _matches(r)]

        total = len(all_rows)
        start = (page - 1) * page_size
        return {
            "upload_id": upload_id,
            "headers":   upload["headers"],
            "rows":      all_rows[start : start + page_size],
            "total":     total,
            "page":      page,
            "page_size": page_size,
            "pages":     max(1, -(-total // page_size)),
        }
    finally:
        if con:
            try: con.close()
            except: pass


def delete_upload(user_id: str, upload_id: int) -> bool:
    """Delete an upload record and its associated Parquet file."""
    parquet_file = _parquet_path(user_id, upload_id)
    if parquet_file.exists():
        try:
            parquet_file.unlink()
        except:
            pass

    with _connect(user_id) as conn:
        res = conn.execute(
            "DELETE FROM excel_uploads WHERE id = ?",
            (upload_id,)
        )
        return res.rowcount > 0


def update_upload_row(user_id: str, upload_id: int, row_index: int, updated_row: dict) -> bool:
    """Update a single row in the upload's data and regenerate Parquet."""
    rows = _fetch_all_rows(user_id, upload_id)
    if not rows or row_index < 0 or row_index >= len(rows):
        return False

    rows[row_index] = updated_row

    upload = get_upload(user_id, upload_id, include_rows=False)

    # Save Parquet first — if it fails, fall back to storing rows in SQLite JSON
    # (avoids data loss: old order was SQLite→Parquet, which cleared SQLite before Parquet succeeded)
    parquet_ok = _save_parquet(user_id, upload_id, upload["headers"], rows)

    rows_val = "[]" if parquet_ok else json.dumps(rows, ensure_ascii=False)
    with _connect(user_id) as conn:
        conn.execute(
            "UPDATE excel_uploads SET rows = ? WHERE id = ?",
            (rows_val, upload_id)
        )
    return True


def promote_header(user_id: str, upload_id: int, row_index: int) -> dict:
    """
    Promote a data row to be the new header.
    Rows before the new header are discarded.
    """
    all_rows = _fetch_all_rows(user_id, upload_id)
    if not all_rows or row_index < 0 or row_index >= len(all_rows):
        raise ValueError("Invalid row index or no rows found")
    
    upload = get_upload(user_id, upload_id, include_rows=False)
    if not upload:
        raise ValueError("Upload record not found")
        
    old_headers = upload["headers"]
    header_row_values = all_rows[row_index]
    
    import re
    def _clean(h):
        h = str(h).strip()
        h = re.sub(r'[^a-zA-Z0-9]', '_', h)
        return h if h and not h[0].isdigit() else f"col_{h}"

    new_raw_headers = [header_row_values.get(h, f"col_{i}") for i, h in enumerate(old_headers)]
    new_headers = [_clean(h) for h in new_raw_headers]
    
    remaining = all_rows[row_index+1:]
    new_data_rows = []
    for r in remaining:
        vals = [r.get(h) for h in old_headers]
        new_data_rows.append(dict(zip(new_headers, vals)))

    with _connect(user_id) as conn:
        conn.execute(
            """
            UPDATE excel_uploads 
            SET headers = ?, rows = ?, row_count = ?, header_row = ?
            WHERE id = ?
            """,
            (json.dumps(new_headers), "[]", len(new_data_rows), row_index, upload_id)
        )

    _save_parquet(user_id, upload_id, new_headers, new_data_rows)
    return {"headers": new_headers, "row_count": len(new_data_rows)}


def search_uploads(
    user_id:  str,
    query:    str,
    page:     int = 1,
    page_size: int = 20,
) -> dict:
    """Full-text search across filename and sheet_name."""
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

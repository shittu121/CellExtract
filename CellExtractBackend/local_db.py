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
from typing import Any, Optional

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
              (filename, sheet_name, header_row, headers, rows,
               row_count, uploaded_at, meta)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                filename,
                sheet_name,
                header_row,
                json.dumps(clean_headers, ensure_ascii=False),
                "[]",  # Store empty list to save space, DuckDB is primary
                len(df),
                datetime.now(timezone.utc).isoformat(),
                json.dumps(meta or {}, ensure_ascii=False),
            ),
        )
        record_id = cur.lastrowid

    # ────── Parquet Saving ──────
    parquet_path = _parquet_path(user_id, record_id)
    parquet_success = False
    try:
        # Save using pyarrow engine - generally more stable for large files
        df.to_parquet(parquet_path, engine='pyarrow', compression='snappy', index=False)
        
        # Immediate validation: Can DuckDB actually read this file?
        # This prevents "No magic bytes" errors later.
        test_con = duckdb.connect()
        test_con.execute(f"SELECT COUNT(*) FROM read_parquet('{str(parquet_path).replace('\\', '/')}')").fetchone()
        test_con.close()
        parquet_success = True
    except Exception as e:
        print(f"DEBUG: Parquet save/validation failed: {e}. Falling back to SQLite JSON.")
        if parquet_path.exists():
            try: parquet_path.unlink()
            except: pass

        # Fallback: Save to SQLite as JSON only if Parquet fails
        rows_json = json.dumps(df.to_dict(orient="records"), ensure_ascii=False)
        with _connect(user_id) as conn:
            conn.execute(
                "UPDATE excel_uploads SET rows = ? WHERE id = ?",
                (rows_json, record_id)
            )

    return get_upload(user_id, record_id, include_rows=False)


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
            SELECT id, filename, sheet_name, header_row,
                   headers, row_count, uploaded_at, meta
            FROM   excel_uploads
            ORDER  BY id DESC
            LIMIT  ? OFFSET ?
            """,
            (page_size, offset),
        ).fetchall()

    items = []
    for r in rows:
        d = dict(r)
        d["headers"] = json.loads(d["headers"])
        d["meta"]    = json.loads(d["meta"])
        d["rows"]    = [] # Ensure rows are never sent in list view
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
    """Delete an upload record and its Parquet file. Returns True if a row was deleted."""
    # Delete parquet file if it exists
    parquet_path = _parquet_path(user_id, upload_id)
    if parquet_path.exists():
        try:
            parquet_path.unlink()
        except OSError:
            pass

    with _connect(user_id) as conn:
        cur = conn.execute(
            "DELETE FROM excel_uploads WHERE id = ?", (upload_id,)
        )
    return cur.rowcount > 0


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
            SELECT id, filename, sheet_name, header_row,
                   headers, row_count, uploaded_at, meta
            FROM   excel_uploads
            WHERE  filename LIKE ? OR sheet_name LIKE ?
            ORDER  BY id DESC
            LIMIT  ? OFFSET ?
            """,
            (q, q, page_size, (page - 1) * page_size),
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

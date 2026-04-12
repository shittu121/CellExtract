"""
_connection.py – Low-level SQLite connection helpers and schema management.

Responsibilities
────────────────
  • Resolve per-user DB and Parquet file paths.
  • Provide a context-managed SQLite connection with auto-commit/close.
  • Ensure the schema is up-to-date on every connection open.
  • Deserialise sqlite3.Row → plain Python dict.
"""
from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path

from config import LOCAL_DB_DIR


# ── path helpers ──────────────────────────────────────────────────────────────

def _db_path(user_id: str) -> Path:
    return LOCAL_DB_DIR / f"{user_id}.db"


def _parquet_path(user_id: str, upload_id: int) -> Path:
    return LOCAL_DB_DIR / f"{user_id}_{upload_id}.parquet"


# ── connection context manager ────────────────────────────────────────────────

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


# ── schema ────────────────────────────────────────────────────────────────────

def _ensure_schema(conn: sqlite3.Connection) -> None:
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS excel_uploads (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            filename    TEXT    NOT NULL,
            category    TEXT    NOT NULL DEFAULT 'Excel',
            sheet_name  TEXT    NOT NULL,
            header_row  INTEGER NOT NULL,
            headers     TEXT    NOT NULL,   -- JSON
            rows        TEXT    NOT NULL,   -- JSON (fallback when Parquet unavailable)
            row_count   INTEGER NOT NULL,
            uploaded_at TEXT    NOT NULL,
            meta        TEXT    NOT NULL DEFAULT '{}'
        );
        CREATE INDEX IF NOT EXISTS idx_filename    ON excel_uploads (filename);
        CREATE INDEX IF NOT EXISTS idx_uploaded_at ON excel_uploads (uploaded_at);
    """)
    # Idempotent column + index additions for older DBs
    cols = [col[1] for col in conn.execute("PRAGMA table_info(excel_uploads)").fetchall()]
    if "category" not in cols:
        conn.execute("ALTER TABLE excel_uploads ADD COLUMN category TEXT NOT NULL DEFAULT 'Excel'")
        conn.commit()
    conn.execute("CREATE INDEX IF NOT EXISTS idx_category ON excel_uploads (category);")


# ── row deserialisation ───────────────────────────────────────────────────────

def _row_to_dict(row: sqlite3.Row, include_rows: bool = True) -> dict:
    d = dict(row)
    d["headers"] = json.loads(d["headers"])
    if include_rows:
        try:
            d["rows"] = json.loads(d["rows"])
        except Exception:
            d["rows"] = []
    else:
        d["rows"] = []
    d["meta"] = json.loads(d["meta"])
    return d

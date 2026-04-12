"""
auth_db.py – Local SQLite authentication (no cloud / no internet required).
User credentials are stored in BASE_DIR/auth.db, exactly like how file data
is stored locally via local_db.  No MongoDB dependency.
"""
from __future__ import annotations

import re
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import bcrypt

from config import BASE_DIR


# ── database path ──────────────────────────────────────────────────────────────

AUTH_DB_PATH: Path = BASE_DIR / "auth.db"


# ── schema ─────────────────────────────────────────────────────────────────────

_CREATE_USERS = """
CREATE TABLE IF NOT EXISTS users (
    id           TEXT PRIMARY KEY,
    email        TEXT UNIQUE NOT NULL COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
);
"""


def _get_conn() -> sqlite3.Connection:
    """Return a SQLite connection with row_factory set."""
    conn = sqlite3.connect(str(AUTH_DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute(_CREATE_USERS)
    conn.commit()
    return conn


# ── helpers ────────────────────────────────────────────────────────────────────

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def _verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode(), hashed.encode())
    except Exception:
        return False


def _row_to_dict(row: sqlite3.Row) -> dict:
    d = dict(row)
    d.pop("password_hash", None)
    return d


# ── public API ─────────────────────────────────────────────────────────────────

class AuthError(Exception):
    """Raised for known authentication / validation failures."""
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def register_user(email: str, password: str) -> dict:
    """Create a new local user account."""
    email = email.strip().lower()
    if not EMAIL_RE.match(email):
        raise AuthError("Invalid e-mail address.")
    if len(password) < 8:
        raise AuthError("Password must be at least 8 characters.")

    now = datetime.now(timezone.utc).isoformat()
    user_id = str(uuid.uuid4())

    with _get_conn() as conn:
        try:
            conn.execute(
                "INSERT INTO users (id, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                (user_id, email, _hash_password(password), now, now),
            )
        except sqlite3.IntegrityError:
            raise AuthError("An account with that e-mail already exists.", status=409)

    return {"id": user_id, "email": email, "created_at": now, "updated_at": now}


def login_user(email: str, password: str) -> dict:
    """Verify credentials and return the user dict (no password_hash)."""
    email = email.strip().lower()
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()

    if not row or not _verify_password(password, row["password_hash"]):
        raise AuthError("Invalid e-mail or password.", status=401)

    return _row_to_dict(row)


def get_user_by_id(user_id: str) -> Optional[dict]:
    """Return user dict or None."""
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        return None
    return _row_to_dict(row)


def update_password(user_id: str, old_password: str, new_password: str) -> None:
    """Change a user's password."""
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            raise AuthError("User not found.", status=404)
        if not _verify_password(old_password, row["password_hash"]):
            raise AuthError("Current password is incorrect.", status=401)
        if len(new_password) < 8:
            raise AuthError("New password must be at least 8 characters.")
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
            (_hash_password(new_password), now, user_id),
        )

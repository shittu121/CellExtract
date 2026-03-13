"""
auth_db.py – MongoDB operations for user authentication (Global/Cloud Mode).
Users register on the web; the desktop app connects to MongoDB to verify credentials.
"""
from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Optional

import bcrypt
from bson import ObjectId
from pymongo import MongoClient, ASCENDING
from pymongo.collection import Collection
from pymongo.errors import DuplicateKeyError

from config import MONGO_URI


# ── connection (lazily shared) ─────────────────────────────────────────────────

_client: Optional[MongoClient] = None


def _get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(MONGO_URI)
    return _client


def _users() -> Collection:
    # This will use the database name provided in the MONGO_URI or default to 'cellextract_auth'
    client = _get_client()
    db = client.get_database() 
    coll = db["users"]
    # Ensure unique index on email (idempotent)
    coll.create_index([("email", ASCENDING)], unique=True)
    return coll


# ── helpers ────────────────────────────────────────────────────────────────────

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def _verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode(), hashed.encode())
    except:
        return False


def _serialize(doc: dict) -> dict:
    """Convert MongoDB document to a JSON-safe dict."""
    doc["id"] = str(doc.pop("_id"))
    return doc


# ── public API ─────────────────────────────────────────────────────────────────

class AuthError(Exception):
    """Raised for known authentication / validation failures."""
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def register_user(email: str, password: str) -> dict:
    """
    Create a new user account (usually called via web portal).
    """
    email = email.strip().lower()
    if not EMAIL_RE.match(email):
        raise AuthError("Invalid e-mail address.")
    if len(password) < 8:
        raise AuthError("Password must be at least 8 characters.")

    now = datetime.now(timezone.utc)
    doc = {
        "email": email,
        "password_hash": _hash_password(password),
        "created_at": now,
        "updated_at": now,
    }
    try:
        result = _users().insert_one(doc)
    except DuplicateKeyError:
        raise AuthError("An account with that e-mail already exists.", status=409)

    doc["_id"] = result.inserted_id
    safe = _serialize(doc)
    safe.pop("password_hash", None)
    return safe


def login_user(email: str, password: str) -> dict:
    """
    Verify credentials against the central MongoDB.
    """
    email = email.strip().lower()
    user = _users().find_one({"email": email})
    if not user or not _verify_password(password, user["password_hash"]):
        raise AuthError("Invalid e-mail or password.", status=401)

    safe = _serialize(user)
    safe.pop("password_hash", None)
    return safe


def get_user_by_id(user_id: str) -> Optional[dict]:
    """Return user document from MongoDB or None if not found."""
    try:
        user = _users().find_one({"_id": ObjectId(user_id)})
    except Exception:
        return None
    if not user:
        return None
    safe = _serialize(user)
    safe.pop("password_hash", None)
    return safe


def update_password(user_id: str, old_password: str, new_password: str) -> None:
    """Change a user's password in MongoDB."""
    user = _users().find_one({"_id": ObjectId(user_id)})
    if not user:
        raise AuthError("User not found.", status=404)
    if not _verify_password(old_password, user["password_hash"]):
        raise AuthError("Current password is incorrect.", status=401)
    if len(new_password) < 8:
        raise AuthError("New password must be at least 8 characters.")

    _users().update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {
            "password_hash": _hash_password(new_password),
            "updated_at": datetime.now(timezone.utc),
        }},
    )

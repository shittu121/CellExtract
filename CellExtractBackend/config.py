"""
config.py – centralized configuration for the compiled desktop app.
Auth (Cloud-based): MongoDB for user accounts and global tracking.
Data (Local-only): SQLite / Parquet for personal business data.
"""
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

def get_base_dir():
    """Return the base directory for local data storage (SQLite/Parquet)."""
    if getattr(sys, 'frozen', False):
        # AppData on Windows (~/Library on Mac) for a permanent home
        if sys.platform == 'win32':
            base = Path(os.environ.get('LOCALAPPDATA', os.path.expanduser('~'))) / "CellExtract"
        else:
            base = Path.home() / ".cellextract"
    else:
        # Development mode
        base = Path(__file__).parent.resolve()
    
    base.mkdir(parents=True, exist_ok=True)
    return base

# ── MongoDB (Central Auth) ──────────────────────────────────────────────────
# This URI should point to your cloud instance (e.g. MongoDB Atlas) for tracking across devices
MONGO_URI: str = os.getenv("MONGO_URI", "mongodb://localhost:27017/cellextract_auth")

# ── JWT ─────────────────────────────────────────────────────────────────────────
JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "cellextract-desktop-secret-123")
JWT_ACCESS_TOKEN_EXPIRES_HOURS: int = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_HOURS", 8760)) # Default to 1 year

# ── Flask ────────────────────────────────────────────────────────────────────────
FLASK_HOST: str = "127.0.0.1" # Only listen for local app requests
FLASK_PORT: int = 5000
FLASK_DEBUG: bool = False

# ── Data Storage (Local) ────────────────────────────────────────────────────────
BASE_DIR = get_base_dir()
LOCAL_DB_DIR: Path = BASE_DIR / "user_data"
LOCAL_DB_DIR.mkdir(parents=True, exist_ok=True)

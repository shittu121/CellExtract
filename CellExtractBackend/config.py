"""
config.py – centralized configuration for the compiled desktop app.
Auth (Local): SQLite for user accounts stored on-device.
Data (Local): SQLite / Parquet for personal business data.
"""
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

def _find_env_file() -> Path | None:
    """Locate .env whether running from source or as a PyInstaller bundle."""
    if getattr(sys, 'frozen', False):
        # Frozen: .env sits next to the .exe, not in the temp extraction dir
        return Path(sys.executable).parent / ".env"
    # Dev: .env is in the same directory as this config.py file
    return Path(__file__).parent / ".env"

_env = _find_env_file()
if _env and _env.exists():
    load_dotenv(_env)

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

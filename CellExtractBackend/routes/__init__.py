"""
routes/ – Flask Blueprint package for the CellExtract API.

Blueprints
──────────
  auth    →  /api/auth/*
  uploads →  /api/uploads/*  (list, get, delete, search, sheets)
  editor  →  /api/uploads/<id>/rows/<idx>  (edit, promote-header)
  docs    →  /api/openapi.json, /docs
"""
from .auth    import auth_bp
from .uploads import uploads_bp
from .editor  import editor_bp
from .docs    import docs_bp

__all__ = ["auth_bp", "uploads_bp", "editor_bp", "docs_bp"]

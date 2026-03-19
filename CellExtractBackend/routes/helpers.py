"""
routes/helpers.py – Shared response helpers used across all route modules.
"""
from flask import jsonify, request


def ok(data, status: int = 200):
    """Return a standard success JSON response."""
    return jsonify({"success": True, "data": data}), status


def err(message: str, status: int = 400):
    """Return a standard error JSON response."""
    return jsonify({"success": False, "error": message}), status


def int_param(name: str, default: int, min_val: int = 1) -> int:
    """Parse an integer from query params with a safe fallback."""
    try:
        v = int(request.args.get(name, default))
        return max(min_val, v)
    except (TypeError, ValueError):
        return default

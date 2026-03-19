"""
api.py – CellExtract Flask application entry point.

All routes are defined in separate Blueprint modules under routes/:
  routes/auth.py     →  /api/auth/*
  routes/uploads.py  →  /api/uploads/*
  routes/editor.py   →  /api/uploads/<id>/rows|promote-header
  routes/docs.py     →  /api/openapi.json, /docs
"""
from __future__ import annotations

from datetime import timedelta

from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from config import (
    FLASK_DEBUG,
    FLASK_HOST,
    FLASK_PORT,
    JWT_ACCESS_TOKEN_EXPIRES_HOURS,
    JWT_SECRET_KEY,
)
from routes import auth_bp, uploads_bp, editor_bp, docs_bp

# ── app setup ──────────────────────────────────────────────────────────────────

app = Flask(__name__)
app.config["JWT_SECRET_KEY"]             = JWT_SECRET_KEY
app.config["JWT_ACCESS_TOKEN_EXPIRES"]   = timedelta(hours=JWT_ACCESS_TOKEN_EXPIRES_HOURS)

CORS(app)
jwt = JWTManager(app)

# ── register blueprints ────────────────────────────────────────────────────────

app.register_blueprint(auth_bp)
app.register_blueprint(uploads_bp)
app.register_blueprint(editor_bp)
app.register_blueprint(docs_bp)

# ── root route ─────────────────────────────────────────────────────────────────

@app.get("/")
def index():
    return jsonify({"name": "CellExtract API", "version": "1.0.0", "status": "online"})

# ── JWT error handlers ─────────────────────────────────────────────────────────

@jwt.unauthorized_loader
def unauthorized(_reason):
    return jsonify({"success": False, "error": f"Missing or invalid access token: {_reason}"}), 401

@jwt.expired_token_loader
def expired_token(_header, _payload):
    return jsonify({"success": False, "error": "Access token has expired. Please log in again."}), 401

# ── HTTP error handlers ────────────────────────────────────────────────────────

@app.errorhandler(Exception)
def handle_exception(e):
    if hasattr(e, "code") and e.code:
        return jsonify({"success": False, "error": str(e)}), e.code
    return jsonify({"success": False, "error": str(e)}), 500

@app.errorhandler(404)
def not_found(_):
    return jsonify({"success": False, "error": "Resource not found. Check the URL."}), 404

@app.errorhandler(405)
def method_not_allowed(_):
    return jsonify({"success": False, "error": "Method not allowed."}), 405

# ── entry point ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("-" * 50)
    print("      CellExtract API  –  Smart Excel Parser      ")
    print("-" * 50)
    print(f"  API:     http://{FLASK_HOST}:{FLASK_PORT}/api")
    print(f"  Swagger: http://{FLASK_HOST}:{FLASK_PORT}/docs")
    print("-" * 50)
    app.run(host=FLASK_HOST, port=FLASK_PORT, debug=FLASK_DEBUG)

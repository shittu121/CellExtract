"""
api.py – Flask REST API for the Smart Excel Processing System.

Auth endpoints  (no JWT required)
──────────────────────────────────
  POST  /api/auth/register
  POST  /api/auth/login
  GET   /api/auth/me           *
  PUT   /api/auth/password     *

Excel endpoints  (* = JWT required)
────────────────────────────────────
  POST  /api/uploads              *  Upload + parse an Excel/CSV file
  GET   /api/uploads              *  List all uploads (paginated)
  GET   /api/uploads/<id>         *  Get a single upload (headers + metadata)
  GET   /api/uploads/<id>/rows    *  Get paginated, filterable rows
  DELETE /api/uploads/<id>        *  Delete an upload
  GET   /api/uploads/search       *  Search by filename / sheet
  POST  /api/uploads/<id>/sheets  *  List all sheets in a workbook (pass file again)
"""
from __future__ import annotations

from datetime import timedelta

from flask import Flask, jsonify, request, render_template_string
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    get_jwt_identity,
    jwt_required,
)

import auth_db
import service
from config import (
    FLASK_DEBUG,
    FLASK_HOST,
    FLASK_PORT,
    JWT_ACCESS_TOKEN_EXPIRES_HOURS,
    JWT_SECRET_KEY,
)
from swagger_spec import SPEC

# ── app setup ──────────────────────────────────────────────────────────────────

app = Flask(__name__)
app.config["JWT_SECRET_KEY"] = JWT_SECRET_KEY
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=JWT_ACCESS_TOKEN_EXPIRES_HOURS)

CORS(app)
jwt = JWTManager(app)


# ── helpers ────────────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return jsonify({
        "name": "CellExtract API",
        "version": "1.0.0",
        "status": "online"
    })


def _ok(data: dict | list, status: int = 200):
    return jsonify({"success": True, "data": data}), status


def _err(message: str, status: int = 400):
    return jsonify({"success": False, "error": message}), status


def _int_param(name: str, default: int, min_val: int = 1) -> int:
    try:
        v = int(request.args.get(name, default))
        return max(min_val, v)
    except (TypeError, ValueError):
        return default


# ── auth ──────────────────────────────────────────────────────────────────────

@app.post("/api/auth/register")
def register():
    """Register a new user account."""
    body = request.get_json(silent=True) or {}
    email    = body.get("email", "").strip()
    password = body.get("password", "")

    if not email or not password:
        return _err("email and password are required.")

    try:
        user = auth_db.register_user(email, password)
    except auth_db.AuthError as exc:
        return _err(str(exc), exc.status)

    token = create_access_token(identity=user["id"])
    return _ok({"user": user, "access_token": token}, 201)


@app.post("/api/auth/login")
def login():
    """Authenticate and receive a JWT access token."""
    body = request.get_json(silent=True) or {}
    email    = body.get("email", "").strip()
    password = body.get("password", "")

    if not email or not password:
        return _err("email and password are required.")

    try:
        user = auth_db.login_user(email, password)
    except auth_db.AuthError as exc:
        return _err(str(exc), exc.status)

    token = create_access_token(identity=user["id"])
    return _ok({"user": user, "access_token": token})


@app.get("/api/auth/me")
@jwt_required()
def me():
    """Return the currently authenticated user's profile."""
    user_id = get_jwt_identity()
    user = auth_db.get_user_by_id(user_id)
    if not user:
        return _err("User not found.", 404)
    return _ok(user)


@app.put("/api/auth/password")
@jwt_required()
def change_password():
    """Change the authenticated user's password."""
    user_id = get_jwt_identity()
    body = request.get_json(silent=True) or {}
    old_pw = body.get("old_password", "")
    new_pw = body.get("new_password", "")

    if not old_pw or not new_pw:
        return _err("old_password and new_password are required.")

    try:
        auth_db.update_password(user_id, old_pw, new_pw)
    except auth_db.AuthError as exc:
        return _err(str(exc), exc.status)

    return _ok({"message": "Password updated successfully."})


# ── uploads ───────────────────────────────────────────────────────────────────

@app.post("/api/uploads")
@jwt_required()
def upload_file():
    """
    Upload and parse an Excel (.xlsx/.xls/.xlsm) or CSV file.

    Multipart form fields
    ─────────────────────
    file             : required – the file to upload
    sheet_name       : optional – which sheet to parse (Excel only)
    force_header_row : optional – 0-based row index to use as header
    """
    user_id = get_jwt_identity()

    if "file" not in request.files:
        return _err("No file provided. Use multipart/form-data with field 'file'.")

    f = request.files["file"]
    if not f.filename:
        return _err("File has no name.")

    sheet_name = request.form.get("sheet_name") or None
    force_hdr  = request.form.get("force_header_row")
    force_hdr  = int(force_hdr) if force_hdr is not None and force_hdr.isdigit() else None

    try:
        record = service.process_upload(
            user_id          = user_id,
            file_bytes       = f.read(),
            filename         = f.filename,
            sheet_name       = sheet_name,
            force_header_row = force_hdr,
        )
    except service.ServiceError as exc:
        return _err(str(exc), exc.status)

    # Return upload without full row data for speed
    record.pop("rows", None)
    return _ok(record, 201)


@app.get("/api/uploads")
@jwt_required()
def list_uploads():
    """List all uploads for the authenticated user (paginated)."""
    user_id   = get_jwt_identity()
    page      = _int_param("page", 1)
    page_size = _int_param("page_size", 20)
    result    = service.list_uploads(user_id, page=page, page_size=page_size)
    return _ok(result)


@app.get("/api/uploads/search")
@jwt_required()
def search_uploads():
    """Search uploads by filename or sheet name."""
    user_id   = get_jwt_identity()
    query     = request.args.get("q", "").strip()
    page      = _int_param("page", 1)
    page_size = _int_param("page_size", 20)

    try:
        result = service.search_uploads(user_id, query, page=page, page_size=page_size)
    except service.ServiceError as exc:
        return _err(str(exc), exc.status)

    return _ok(result)


@app.get("/api/uploads/<int:upload_id>")
@jwt_required()
def get_upload(upload_id: int):
    """Get a single upload's metadata and headers (without row data)."""
    user_id = get_jwt_identity()
    try:
        record = service.get_upload(user_id, upload_id)
    except service.ServiceError as exc:
        return _err(str(exc), exc.status)

    record_light = {k: v for k, v in record.items() if k != "rows"}
    return _ok(record_light)


@app.get("/api/uploads/<int:upload_id>/rows")
@jwt_required()
def get_upload_rows(upload_id: int):
    """
    Get paginated rows for an upload.

    Query params
    ────────────
    page, page_size : pagination
    Any extra query params are treated as column=value equality filters.
    """
    user_id   = get_jwt_identity()
    page      = _int_param("page", 1)
    page_size = _int_param("page_size", 100)

    # Everything that isn't a known param is a column filter
    reserved = {"page", "page_size"}
    filters  = {k: v for k, v in request.args.items() if k not in reserved}

    try:
        result = service.get_upload_rows(
            user_id, upload_id, page=page, page_size=page_size,
            filters=filters or None,
        )
    except service.ServiceError as exc:
        return _err(str(exc), exc.status)

    return _ok(result)


@app.delete("/api/uploads/<int:upload_id>")
@jwt_required()
def delete_upload(upload_id: int):
    """Delete an upload and all its data."""
    user_id = get_jwt_identity()
    try:
        service.delete_upload(user_id, upload_id)
    except service.ServiceError as exc:
        return _err(str(exc), exc.status)

    return _ok({"message": f"Upload {upload_id} deleted."})


@app.post("/api/uploads/sheets")
@jwt_required()
def list_sheets():
    """
    List all sheet names in an uploaded Excel file (without saving).

    Multipart form fields
    ─────────────────────
    file : the Excel workbook
    """
    user_id = get_jwt_identity()

    if "file" not in request.files:
        return _err("No file provided.")

    f = request.files["file"]
    if not f.filename:
        return _err("File has no name.")

    try:
        sheets = service.get_sheets(user_id, f.read(), f.filename)
    except service.ServiceError as exc:
        return _err(str(exc), exc.status)

    return _ok({"sheets": sheets})


# ── swagger / docs ────────────────────────────────────────────────────────────

_SWAGGER_UI = """
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CellExtract API – Swagger UI</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', sans-serif; background: #0f1117; }
    #swagger-ui .topbar { background: linear-gradient(135deg, #1a1d2e 0%, #16213e 100%); border-bottom: 1px solid #2d3561; }
    #swagger-ui .topbar .download-url-wrapper input[type=text] { border: 1px solid #2d3561; background: #1a1d2e; color: #e2e8f0; }
    #swagger-ui .info .title { color: #7c6af7; font-size: 2rem; }
    #swagger-ui .info p, #swagger-ui .info li, #swagger-ui .info table td { color: #94a3b8; }
    #swagger-ui .opblock-tag { color: #e2e8f0; border-bottom: 1px solid #2d3561; }
    #swagger-ui .scheme-container { background: #0f1117; box-shadow: none; border-bottom: 1px solid #2d3561; }
    #swagger-ui section.models { border: 1px solid #2d3561; background: #0f1117; }
    #swagger-ui .model-box { background: #1a1d2e; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
  <script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-standalone-preset.js"></script>
  <script>
    SwaggerUIBundle({
      url: "/api/openapi.json",
      dom_id: "#swagger-ui",
      deepLinking: true,
      presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
      layout: "StandaloneLayout",
      persistAuthorization: true,
      tryItOutEnabled: true,
      displayRequestDuration: true,
      filter: true,
      syntaxHighlight: { activated: true, theme: "monokai" },
    });
  </script>
</body>
</html>
"""


@app.get("/api/openapi.json")
def openapi_spec():
    """Serve the raw OpenAPI 3.0 JSON spec."""
    return jsonify(SPEC)


@app.get("/docs")
def swagger_ui():
    """Serve the Swagger UI for interactive API exploration."""
    return render_template_string(_SWAGGER_UI)


# ── error handlers ─────────────────────────────────────────────────────────────

@app.errorhandler(Exception)
def handle_exception(e):
    # Pass through HTTP errors
    if hasattr(e, 'code') and e.code:
        return _err(f"HTTP Error: {str(e)}", e.code)
    # Generic exception
    return _err(str(e), 500)


@app.errorhandler(404)
def not_found(_):
    return _err("Resource not found. Check the URL.", 404)


@app.errorhandler(405)
def method_not_allowed(_):
    return _err("Method not allowed. Check the correct HTTP method (GET/POST/etc).", 405)


@jwt.unauthorized_loader
def unauthorized(_reason):
    return _err(f"Missing or invalid access token: {_reason}", 401)


@jwt.expired_token_loader
def expired_token(_header, _payload):
    return _err("Access token has expired. Please log in again.", 401)


# ── entry point ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("-" * 50)
    print("      CellExtract API  –  Smart Excel Parser      ")
    print("-" * 50)
    print(f"  API:     http://{FLASK_HOST}:{FLASK_PORT}/api")
    print(f"  Swagger: http://{FLASK_HOST}:{FLASK_PORT}/docs")
    print("-" * 50)
    app.run(host=FLASK_HOST, port=FLASK_PORT, debug=FLASK_DEBUG)

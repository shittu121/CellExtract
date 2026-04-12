"""
routes/uploads.py – File upload and retrieval endpoints.

Routes
──────
  POST    /api/uploads                   Upload + parse a file
  GET     /api/uploads                   List uploads (paginated)
  GET     /api/uploads/search            Search uploads
  GET     /api/uploads/<id>              Get upload metadata
  GET     /api/uploads/<id>/rows         Get paginated rows (with filters)
  DELETE  /api/uploads/<id>              Delete upload
  POST    /api/uploads/sheets            List sheets in a workbook
"""
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity, jwt_required

import service
from .helpers import ok, err, int_param

uploads_bp = Blueprint("uploads", __name__, url_prefix="/api/uploads")


@uploads_bp.post("")
@jwt_required()
def upload_file():
    """Upload and parse an Excel/CSV file."""
    user_id = get_jwt_identity()

    if "file" not in request.files:
        return err("No file provided. Use multipart/form-data with field 'file'.")

    f = request.files["file"]
    if not f.filename:
        return err("File has no name.")

    sheet_name = request.form.get("sheet_name") or None
    category   = request.form.get("category", "Excel")
    force_hdr  = request.form.get("force_header_row")
    force_hdr  = int(force_hdr) if force_hdr is not None and force_hdr.isdigit() else None

    try:
        record = service.process_upload(
            user_id          = user_id,
            file_bytes       = f.read(),
            filename         = f.filename,
            category         = category,
            sheet_name       = sheet_name,
            force_header_row = force_hdr,
        )
    except service.ServiceError as exc:
        return err(str(exc), exc.status)

    record.pop("rows", None)
    return ok(record, 201)


@uploads_bp.get("")
@jwt_required()
def list_uploads():
    """List all uploads for the authenticated user (paginated)."""
    user_id   = get_jwt_identity()
    page      = int_param("page", 1)
    page_size = int_param("page_size", 20)
    result    = service.list_uploads(user_id, page=page, page_size=page_size)
    return ok(result)


@uploads_bp.get("/search")
@jwt_required()
def search_uploads():
    """Search uploads by filename or sheet name."""
    user_id   = get_jwt_identity()
    query     = request.args.get("q", "").strip()
    page      = int_param("page", 1)
    page_size = int_param("page_size", 20)

    try:
        result = service.search_uploads(user_id, query, page=page, page_size=page_size)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)

    return ok(result)


@uploads_bp.get("/sheets")
@jwt_required()
def list_sheets_get():
    """List all sheet names (GET version – pass filename as query param)."""
    return err("Use POST /api/uploads/sheets to list sheets.", 405)


@uploads_bp.post("/sheets")
@jwt_required()
def list_sheets():
    """List all sheet names in an uploaded Excel file (without saving)."""
    user_id = get_jwt_identity()

    if "file" not in request.files:
        return err("No file provided.")

    f = request.files["file"]
    if not f.filename:
        return err("File has no name.")

    try:
        sheets = service.get_sheets(user_id, f.read(), f.filename)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)

    return ok({"sheets": sheets})


@uploads_bp.get("/<int:upload_id>")
@jwt_required()
def get_upload(upload_id: int):
    """Get a single upload's metadata and headers (without row data)."""
    user_id = get_jwt_identity()
    try:
        record = service.get_upload(user_id, upload_id)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)

    record_light = {k: v for k, v in record.items() if k != "rows"}
    return ok(record_light)


@uploads_bp.get("/<int:upload_id>/rows")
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
    page      = int_param("page", 1)
    page_size = int_param("page_size", 100)

    reserved = {"page", "page_size"}
    filters  = {k: v for k, v in request.args.items() if k not in reserved}

    try:
        result = service.get_upload_rows(
            user_id, upload_id, page=page, page_size=page_size,
            filters=filters or None,
        )
    except service.ServiceError as exc:
        return err(str(exc), exc.status)

    return ok(result)


@uploads_bp.post("/create")
@jwt_required()
def create_dataset():
    """
    Create a new dataset from scratch (no file upload).
    Body: { name, category, headers: [str], rows: [{col: val}] }
    """
    user_id = get_jwt_identity()
    body = request.get_json(silent=True) or {}
    name     = body.get("name", "").strip()
    category = body.get("category", "Manual").strip()
    headers  = body.get("headers", [])
    rows     = body.get("rows", [])

    if not isinstance(headers, list):
        return err("'headers' must be a list of column names.")
    try:
        record = service.create_dataset(user_id, name, category, headers, rows)
        record.pop("rows", None)
        return ok(record, 201)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)
    except Exception as exc:
        return err(str(exc))


@uploads_bp.delete("/<int:upload_id>")
@jwt_required()
def delete_upload(upload_id: int):
    """Delete an upload and all its data."""
    user_id = get_jwt_identity()
    try:
        service.delete_upload(user_id, upload_id)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)

    return ok({"message": f"Upload {upload_id} deleted."})

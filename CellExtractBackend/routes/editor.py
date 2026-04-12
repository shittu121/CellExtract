"""
routes/editor.py – Data editing endpoints.

Routes
──────
  PATCH   /api/uploads/<id>/rows/<row_index>           Edit a single cell/row
  POST    /api/uploads/<id>/promote-header/<row_index>  Promote row to header
"""
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity, jwt_required

import service
from .helpers import ok, err

editor_bp = Blueprint("editor", __name__, url_prefix="/api/uploads")


@editor_bp.post("/<int:upload_id>/rows")
@jwt_required()
def append_rows(upload_id: int):
    """Append one or more rows. Body: [ {col: value, ...}, ... ] or { col: value } for a single row."""
    user_id = get_jwt_identity()
    body = request.get_json(silent=True)
    if body is None:
        return err("JSON body required.")
    # Accept a single dict or a list
    rows = body if isinstance(body, list) else [body]
    if not rows:
        return err("At least one row is required.")
    try:
        result = service.append_rows(user_id, upload_id, rows)
        return ok(result, 201)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)
    except Exception as exc:
        return err(str(exc))


@editor_bp.patch("/<int:upload_id>/rows/<int:row_index>")
@jwt_required()
def update_row(upload_id: int, row_index: int):
    """Update all field values of a single data row."""
    user_id = get_jwt_identity()
    data = request.get_json() or {}

    try:
        success = service.update_row(user_id, upload_id, row_index, data)
        if not success:
            return err("Row update failed. Check the row index.", 400)
        return ok({"updated": True})
    except Exception as exc:
        return err(str(exc))


@editor_bp.post("/<int:upload_id>/promote-header/<int:row_index>")
@jwt_required()
def promote_header(upload_id: int, row_index: int):
    """Promote a data row to be the table's new header row."""
    user_id = get_jwt_identity()

    try:
        result = service.promote_header(user_id, upload_id, row_index)
        return ok(result)
    except ValueError as exc:
        return err(str(exc), 400)
    except Exception as exc:
        return err(str(exc))


@editor_bp.delete("/<int:upload_id>/rows/<int:row_index>")
@jwt_required()
def delete_row(upload_id: int, row_index: int):
    """Delete a single data row by its absolute (0-based) index."""
    user_id = get_jwt_identity()
    try:
        service.delete_row(user_id, upload_id, row_index)
        return ok({"deleted": True})
    except service.ServiceError as exc:
        return err(str(exc), exc.status)
    except Exception as exc:
        return err(str(exc))


@editor_bp.patch("/<int:upload_id>/headers/<col_name>")
@jwt_required()
def rename_header(upload_id: int, col_name: str):
    """Rename a column header. Body: { new_name: string }"""
    user_id = get_jwt_identity()
    body = request.get_json(silent=True) or {}
    new_name = body.get("new_name", "").strip()
    if not new_name:
        return err("new_name is required.")
    try:
        result = service.rename_header(user_id, upload_id, col_name, new_name)
        return ok(result)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)
    except Exception as exc:
        return err(str(exc))


@editor_bp.delete("/<int:upload_id>/columns/<col_name>")
@jwt_required()
def delete_column(upload_id: int, col_name: str):
    """Delete a column entirely — removes it from headers and strips its data from all rows."""
    user_id = get_jwt_identity()
    try:
        result = service.delete_column(user_id, upload_id, col_name)
        return ok(result)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)
    except Exception as exc:
        return err(str(exc))


@editor_bp.delete("/<int:upload_id>/columns/<col_name>/data")
@jwt_required()
def clear_column_data(upload_id: int, col_name: str):
    """Clear all values for a column (set to empty string). Body not required."""
    user_id = get_jwt_identity()
    try:
        result = service.clear_column_data(user_id, upload_id, col_name)
        return ok(result)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)
    except Exception as exc:
        return err(str(exc))


VALID_TYPES = {"text", "integer", "decimal", "date"}


@editor_bp.patch("/<int:upload_id>/column-types")
@jwt_required()
def set_column_types(upload_id: int):
    """Set data types for one or more columns. Body: { col_name: 'integer'|'decimal'|'date'|'text' }"""
    user_id = get_jwt_identity()
    body = request.get_json(silent=True) or {}
    if not isinstance(body, dict) or not body:
        return err("Body must be a non-empty JSON object mapping column names to types.")
    # Validate type values
    invalid = [t for t in body.values() if t not in VALID_TYPES]
    if invalid:
        return err(f"Invalid type(s): {invalid}. Allowed: {sorted(VALID_TYPES)}", 422)
    try:
        result = service.set_column_types(user_id, upload_id, body)
        return ok(result)
    except service.ServiceError as exc:
        return err(str(exc), exc.status)
    except Exception as exc:
        return err(str(exc))

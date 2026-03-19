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

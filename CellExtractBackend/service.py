"""
service.py – Orchestration layer between the API and the data/extraction layers.

Responsibilities
────────────────
• Accept an uploaded file (bytes + filename)
• Detect file type and dispatch to the correct parser
• Persist the result to the user's local SQLite DB
• Expose query / search helpers
"""
from __future__ import annotations

from pathlib import Path
from typing import Any, Optional

import local_db
import smart_extractor


class ServiceError(Exception):
    """Known, user-facing service error."""
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


ALLOWED_EXTENSIONS = {".xlsx", ".xls", ".xlsm", ".csv", ".pdf", ".docx", ".doc"}


def _extension(filename: str) -> str:
    return Path(filename).suffix.lower()


# ── upload & parse ─────────────────────────────────────────────────────────────

def process_upload(
    user_id:          str,
    file_bytes:       bytes,
    filename:         str,
    category:         str = 'Excel',
    sheet_name:       Optional[str] = None,
    force_header_row: Optional[int] = None,
) -> dict:
    """
    Parse an uploaded file and save results to the user's local DB.

    Returns the saved upload record.
    """
    ext = _extension(filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise ServiceError(
            f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # 1) Stop early if we already know the target sheet exists
    if sheet_name and local_db.upload_exists(user_id, filename, sheet_name):
        raise ServiceError(f"File/Sheet '{sheet_name}' from file '{filename}' has already been uploaded.")

    try:
        if ext == ".csv":
            parsed = smart_extractor.parse_csv(
                file_bytes,
                force_header_row=force_header_row,
            )
        elif ext == ".pdf":
            parsed = smart_extractor.parse_pdf(file_bytes)
        elif ext in {".docx", ".doc"}:
            parsed = smart_extractor.parse_word(file_bytes)
        else:
            parsed = smart_extractor.parse_excel(
                file_bytes,
                sheet_name=sheet_name,
                force_header_row=force_header_row,
            )
    except Exception as exc:
        raise ServiceError(f"Failed to parse file: {exc}")

    # 2) Stop if an implicit/fallback sheet already exists
    actual_sheet = parsed["sheet_name"]
    if not sheet_name and local_db.upload_exists(user_id, filename, actual_sheet):
        raise ServiceError(f"Sheet '{actual_sheet}' from file '{filename}' has already been uploaded.")

    meta: dict = {"detection_score": parsed["score"]}
    if parsed.get("warning"):
        meta["detection_warning"] = parsed["warning"]

    record = local_db.save_upload(
        user_id    = user_id,
        filename   = filename,
        category   = category,
        sheet_name = actual_sheet,
        header_row = parsed["header_row"],
        headers    = parsed["headers"],
        rows       = parsed["rows"],
        meta       = meta,
    )

    # Attach the warning to the returned record so the API can surface it
    if parsed.get("warning"):
        record["_warning"] = parsed["warning"]

    return record


def get_sheets(user_id: str, file_bytes: bytes, filename: str) -> list[str]:
    """Return all sheet names from an Excel workbook without saving anything."""
    ext = _extension(filename)
    if ext not in ALLOWED_EXTENSIONS or ext == ".csv":
        raise ServiceError("Sheet listing is only available for Excel files.")
    try:
        return smart_extractor.list_sheets(file_bytes)
    except Exception as exc:
        raise ServiceError(f"Could not read workbook: {exc}")


# ── query helpers ──────────────────────────────────────────────────────────────

def list_uploads(user_id: str, page: int = 1, page_size: int = 20) -> dict:
    return local_db.list_uploads(user_id, page=page, page_size=page_size)


def get_upload(user_id: str, upload_id: int) -> Optional[dict]:
    record = local_db.get_upload(user_id, upload_id)
    if record is None:
        raise ServiceError("Upload not found.", status=404)
    return record


def get_upload_rows(
    user_id:   str,
    upload_id: int,
    page:      int = 1,
    page_size: int = 100,
    filters:   Optional[dict[str, Any]] = None,
) -> dict:
    result = local_db.get_upload_rows(
        user_id, upload_id, page=page, page_size=page_size, filters=filters
    )
    if not result:
        raise ServiceError("Upload not found.", status=404)
    return result


def delete_upload(user_id: str, upload_id: int) -> None:
    deleted = local_db.delete_upload(user_id, upload_id)
    if not deleted:
        raise ServiceError("Upload not found.", status=404)


def search_uploads(
    user_id:   str,
    query:     str,
    page:      int = 1,
    page_size: int = 20,
) -> dict:
    if not query or not query.strip():
        raise ServiceError("Search query must not be empty.")
    return local_db.search_uploads(user_id, query.strip(), page=page, page_size=page_size)


def update_row(user_id: str, upload_id: int, row_index: int, updated_row: dict) -> bool:
    return local_db.update_upload_row(user_id, upload_id, row_index, updated_row)


def promote_header(user_id: str, upload_id: int, row_index: int) -> dict:
    return local_db.promote_header(user_id, upload_id, row_index)


def delete_row(user_id: str, upload_id: int, row_index: int) -> bool:
    deleted = local_db.delete_upload_row(user_id, upload_id, row_index)
    if not deleted:
        raise ServiceError("Row not found or index out of range.", status=404)
    return True


def rename_header(user_id: str, upload_id: int, old_col: str, new_col: str) -> dict:
    try:
        return local_db.rename_header(user_id, upload_id, old_col, new_col)
    except ValueError as exc:
        raise ServiceError(str(exc))


def append_rows(user_id: str, upload_id: int, new_rows: list[dict]) -> dict:
    """Append rows to an existing upload."""
    if not new_rows:
        raise ServiceError("At least one row is required.")
    try:
        return local_db.append_rows(user_id, upload_id, new_rows)
    except ValueError as exc:
        raise ServiceError(str(exc), 404)


def create_dataset(
    user_id:  str,
    name:     str,
    category: str,
    headers:  list[str],
    rows:     list[dict],
) -> dict:
    """Create a new dataset from scratch."""
    name = (name or "").strip()
    if not name:
        raise ServiceError("Dataset name is required.")
    if not headers or not any(h.strip() for h in headers):
        raise ServiceError("At least one column is required.")
    return local_db.create_dataset(user_id, name, category or "Manual", headers, rows)


def delete_column(user_id: str, upload_id: int, col: str) -> dict:
    """Remove a column and all its data from an upload."""
    try:
        return local_db.delete_column(user_id, upload_id, col)
    except ValueError as exc:
        raise ServiceError(str(exc), 404)


def clear_column_data(user_id: str, upload_id: int, col: str) -> dict:
    """Set all values for a column to empty string."""
    try:
        return local_db.clear_column_data(user_id, upload_id, col)
    except ValueError as exc:
        raise ServiceError(str(exc), 404)


def set_column_types(user_id: str, upload_id: int, types: dict) -> dict:
    """Persist column data types ({col: 'integer'|'decimal'|'date'|'text'}) into meta."""
    try:
        return local_db.save_column_types(user_id, upload_id, types)
    except ValueError as exc:
        raise ServiceError(str(exc), 404)

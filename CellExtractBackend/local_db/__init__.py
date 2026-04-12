"""
local_db – Per-user SQLite + Parquet data store.

Package layout
──────────────
  _connection.py   DB/Parquet paths, _connect context manager, schema, deserialise
  _storage.py      _save_parquet / _fetch_all_rows (DuckDB ↔ Parquet)
  uploads.py       Upload-level CRUD (save / get / list / delete / search)
  rows.py          Row-level operations (get_rows / update / delete / append / promote)
  columns.py       Column operations (rename / delete / clear / save_column_types)
  datasets.py      Create a dataset from scratch (no file upload)

All public names are re-exported here so that existing callers using
  `import local_db; local_db.save_upload(...)`
continue to work without modification.
"""

# ── connection / low-level (internal use only — not re-exported) ──────────────
from ._connection import _connect, _db_path, _parquet_path, _row_to_dict   # noqa: F401
from ._storage    import _save_parquet, _fetch_all_rows                    # noqa: F401

# ── uploads ───────────────────────────────────────────────────────────────────
from .uploads import (          # noqa: F401
    save_upload,
    get_upload,
    upload_exists,
    list_uploads,
    delete_upload,
    search_uploads,
)

# ── rows ──────────────────────────────────────────────────────────────────────
from .rows import (             # noqa: F401
    get_upload_rows,
    update_upload_row,
    delete_upload_row,
    append_rows,
    promote_header,
)

# ── columns ───────────────────────────────────────────────────────────────────
from .columns import (          # noqa: F401
    rename_header,
    delete_column,
    clear_column_data,
    save_column_types,
)

# ── datasets ──────────────────────────────────────────────────────────────────
from .datasets import (         # noqa: F401
    create_dataset,
)

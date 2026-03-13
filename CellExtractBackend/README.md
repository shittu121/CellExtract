# CellExtract – Smart Excel Processing API

A **production-ready REST API** that automatically detects headers in Excel / CSV files and stores each user's data in their own local SQLite database, with MongoDB handling authentication.

---

## Architecture

```
CellExtract/
├── api.py              ← Flask REST API (entry point)
├── service.py          ← Orchestration layer
├── smart_extractor.py  ← Intelligent header detection + parsing
├── auth_db.py          ← MongoDB auth (register / login / profile)
├── local_db.py         ← Per-user SQLite storage
├── config.py           ← Env-based configuration
├── test.py             ← Unit + integration tests
├── requirements.txt
├── .env.example        ← Copy to .env and fill in
└── user_dbs/           ← Auto-created; one .db file per user
```

---

## Quick Start

### 1 – Prerequisites

| Tool | Version |
|------|---------|
| Python | 3.11+ |
| MongoDB | 6+ (local or Atlas) |

### 2 – Install dependencies

```bash
pip install -r requirements.txt
```

### 3 – Configure

```bash
cp .env.example .env
# Edit .env:
#   MONGO_URI        – your MongoDB connection string
#   JWT_SECRET_KEY   – a long random secret  (keep private!)
```

### 4 – Run the API

```bash
python api.py
# 🚀  CellExtract API starting on http://0.0.0.0:5000
```

### 5 – Run tests

```bash
python test.py --unit          # unit tests (no server needed)
python test.py                 # unit + integration (server must be running)
```

---

## API Reference

All responses follow the envelope:

```json
{ "success": true,  "data": { ... } }
{ "success": false, "error": "message" }
```

Protected routes require:

```
Authorization: Bearer <access_token>
```

### Auth

| Method | Path | Body / Notes |
|--------|------|--------------|
| `POST` | `/api/auth/register` | `{ email, password }` → returns `user + access_token` |
| `POST` | `/api/auth/login`    | `{ email, password }` → returns `user + access_token` |
| `GET`  | `/api/auth/me`       | 🔒 Current user profile |
| `PUT`  | `/api/auth/password` | 🔒 `{ old_password, new_password }` |

### Excel Uploads

| Method   | Path | Description |
|----------|------|-------------|
| `POST`   | `/api/uploads` | 🔒 Upload & parse Excel/CSV |
| `GET`    | `/api/uploads` | 🔒 List uploads (paginated) |
| `GET`    | `/api/uploads/search?q=…` | 🔒 Search by filename/sheet |
| `GET`    | `/api/uploads/<id>` | 🔒 Get upload metadata |
| `GET`    | `/api/uploads/<id>/rows` | 🔒 Paginated rows + optional column filters |
| `DELETE` | `/api/uploads/<id>` | 🔒 Delete upload |
| `POST`   | `/api/uploads/sheets` | 🔒 List sheet names (no save) |

#### Upload a file (multipart/form-data)

```
POST /api/uploads
Content-Type: multipart/form-data

file              = <file>           required
sheet_name        = Sales            optional (Excel only)
force_header_row  = 2                optional (0-based)
```

#### Get rows with filters

Any query param that isn't `page` or `page_size` is treated as a **column = value** filter:

```
GET /api/uploads/3/rows?page=1&page_size=50&Department=Engineering
```

---

## Header Detection Algorithm

Each row in the first 30 rows is scored on six criteria:

| Criterion | Max pts | Logic |
|-----------|---------|-------|
| Text ratio | 30 | Fraction of cells that are strings |
| Fill ratio | 25 | Fraction of non-empty cells |
| Uniqueness | 20 | All values are distinct |
| Keyword match | 15 | Hits against 60+ common header words |
| Type-change signal | 15 | Next row has different data types |
| Length sweet-spot | 10 | Average string length 2–40 chars |

The row with the **highest score** is automatically selected as the header.

---

## Per-user Local Databases

Each user's data is isolated in `user_dbs/<user_id>.db` (SQLite).  
For a desktop app, the API binary and this folder live on the **user's machine** — no shared database, no data leakage between users.

The `excel_uploads` table stores headers as a JSON array and all data rows as a JSON array of objects, so any Excel structure is supported without schema migrations.

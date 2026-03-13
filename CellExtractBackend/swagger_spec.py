"""
swagger_spec.py – OpenAPI 3.0 specification for the CellExtract API.

Served at  GET /api/openapi.json
UI at      GET /docs
"""

SPEC: dict = {
    "openapi": "3.0.3",
    "info": {
        "title": "CellExtract – Smart Excel Processing API",
        "version": "1.0.0",
        "description": (
            "Upload Excel or CSV files and let the **smart header-detection engine** "
            "automatically find your headers — no user input required.\n\n"
            "Each user's data is stored in their own local SQLite database. "
            "Authentication is handled via **MongoDB + JWT**.\n\n"
            "### How to authenticate\n"
            "1. Call `POST /api/auth/register` or `POST /api/auth/login`\n"
            "2. Copy the `access_token` from the response\n"
            "3. Click **Authorize** (🔒) and paste: `Bearer <token>`"
        ),
        "contact": {"name": "CellExtract Team"},
        "license": {"name": "MIT"},
    },
    "servers": [
        {"url": "http://localhost:5000", "description": "Local dev server"},
    ],
    "tags": [
        {"name": "Auth",    "description": "Registration, login, profile, password"},
        {"name": "Uploads", "description": "Upload, parse, query and delete Excel / CSV files"},
    ],

    # ── security scheme ────────────────────────────────────────────────────────
    "components": {
        "securitySchemes": {
            "BearerAuth": {
                "type": "http",
                "scheme": "bearer",
                "bearerFormat": "JWT",
                "description": "Paste your JWT access_token here (without the 'Bearer ' prefix — Swagger adds it).",
            }
        },
        "schemas": {

            # ── shared wrappers ────────────────────────────────────────────────
            "SuccessWrapper": {
                "type": "object",
                "properties": {
                    "success": {"type": "boolean", "example": True},
                    "data":    {"type": "object"},
                },
            },
            "ErrorWrapper": {
                "type": "object",
                "properties": {
                    "success": {"type": "boolean", "example": False},
                    "error":   {"type": "string", "example": "Something went wrong."},
                },
            },

            # ── auth ───────────────────────────────────────────────────────────
            "AuthRequest": {
                "type": "object",
                "required": ["email", "password"],
                "properties": {
                    "email":    {"type": "string", "format": "email",    "example": "alice@example.com"},
                    "password": {"type": "string", "format": "password", "example": "supersecret123"},
                },
            },
            "AuthResponse": {
                "type": "object",
                "properties": {
                    "user": {
                        "type": "object",
                        "properties": {
                            "id":         {"type": "string", "example": "663f1a2b3c4d5e6f7a8b9c0d"},
                            "email":      {"type": "string", "example": "alice@example.com"},
                            "created_at": {"type": "string", "format": "date-time"},
                            "updated_at": {"type": "string", "format": "date-time"},
                        },
                    },
                    "access_token": {"type": "string", "example": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."},
                },
            },
            "ChangePasswordRequest": {
                "type": "object",
                "required": ["old_password", "new_password"],
                "properties": {
                    "old_password": {"type": "string", "format": "password", "example": "supersecret123"},
                    "new_password": {"type": "string", "format": "password", "example": "newSecret456!"},
                },
            },

            # ── uploads ────────────────────────────────────────────────────────
            "UploadSummary": {
                "type": "object",
                "properties": {
                    "id":          {"type": "integer", "example": 1},
                    "filename":    {"type": "string",  "example": "employees.xlsx"},
                    "sheet_name":  {"type": "string",  "example": "Sheet1"},
                    "header_row":  {"type": "integer", "example": 0},
                    "headers":     {"type": "array", "items": {"type": "string"}, "example": ["Name", "Age", "Email"]},
                    "row_count":   {"type": "integer", "example": 42},
                    "uploaded_at": {"type": "string", "format": "date-time"},
                    "meta": {
                        "type": "object",
                        "properties": {
                            "detection_score": {"type": "number", "example": 87.5},
                        },
                    },
                },
            },
            "PaginatedUploads": {
                "type": "object",
                "properties": {
                    "items":     {"type": "array", "items": {"$ref": "#/components/schemas/UploadSummary"}},
                    "total":     {"type": "integer", "example": 3},
                    "page":      {"type": "integer", "example": 1},
                    "page_size": {"type": "integer", "example": 20},
                    "pages":     {"type": "integer", "example": 1},
                },
            },
            "PaginatedRows": {
                "type": "object",
                "properties": {
                    "upload_id": {"type": "integer", "example": 1},
                    "headers":   {"type": "array", "items": {"type": "string"}, "example": ["Name", "Age", "Email"]},
                    "rows": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "additionalProperties": True,
                            "example": {"Name": "Alice", "Age": 30, "Email": "alice@example.com"},
                        },
                    },
                    "total":     {"type": "integer", "example": 42},
                    "page":      {"type": "integer", "example": 1},
                    "page_size": {"type": "integer", "example": 100},
                    "pages":     {"type": "integer", "example": 1},
                },
            },
            "SheetsList": {
                "type": "object",
                "properties": {
                    "sheets": {"type": "array", "items": {"type": "string"}, "example": ["Sales", "Summary", "Raw"]},
                },
            },
        },

        # ── reusable responses ─────────────────────────────────────────────────
        "responses": {
            "Unauthorized": {
                "description": "Missing or expired JWT token.",
                "content": {
                    "application/json": {"schema": {"$ref": "#/components/schemas/ErrorWrapper"}}
                },
            },
            "NotFound": {
                "description": "Resource not found.",
                "content": {
                    "application/json": {"schema": {"$ref": "#/components/schemas/ErrorWrapper"}}
                },
            },
            "BadRequest": {
                "description": "Validation error.",
                "content": {
                    "application/json": {"schema": {"$ref": "#/components/schemas/ErrorWrapper"}}
                },
            },
        },
    },

    # ── paths ──────────────────────────────────────────────────────────────────
    "paths": {

        # ── auth ───────────────────────────────────────────────────────────────

        "/api/auth/register": {
            "post": {
                "tags":    ["Auth"],
                "summary": "Register a new account",
                "description": "Creates a new user and returns a JWT access token. Passwords must be ≥ 8 characters.",
                "operationId": "register",
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema":  {"$ref": "#/components/schemas/AuthRequest"},
                            "example": {"email": "alice@example.com", "password": "supersecret123"},
                        }
                    },
                },
                "responses": {
                    "201": {
                        "description": "Account created successfully.",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "allOf": [
                                        {"$ref": "#/components/schemas/SuccessWrapper"},
                                        {"properties": {"data": {"$ref": "#/components/schemas/AuthResponse"}}},
                                    ]
                                }
                            }
                        },
                    },
                    "400": {"$ref": "#/components/responses/BadRequest"},
                    "409": {"description": "Email already registered.", "content": {"application/json": {"schema": {"$ref": "#/components/schemas/ErrorWrapper"}}}},
                },
            }
        },

        "/api/auth/login": {
            "post": {
                "tags":    ["Auth"],
                "summary": "Log in and receive a JWT token",
                "operationId": "login",
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema":  {"$ref": "#/components/schemas/AuthRequest"},
                            "example": {"email": "alice@example.com", "password": "supersecret123"},
                        }
                    },
                },
                "responses": {
                    "200": {
                        "description": "Login successful.",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "allOf": [
                                        {"$ref": "#/components/schemas/SuccessWrapper"},
                                        {"properties": {"data": {"$ref": "#/components/schemas/AuthResponse"}}},
                                    ]
                                }
                            }
                        },
                    },
                    "401": {"description": "Invalid credentials.", "content": {"application/json": {"schema": {"$ref": "#/components/schemas/ErrorWrapper"}}}},
                },
            }
        },

        "/api/auth/me": {
            "get": {
                "tags":        ["Auth"],
                "summary":     "Get current user profile",
                "operationId": "getMe",
                "security":    [{"BearerAuth": []}],
                "responses": {
                    "200": {
                        "description": "Current user data.",
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/SuccessWrapper"}}},
                    },
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                },
            }
        },

        "/api/auth/password": {
            "put": {
                "tags":        ["Auth"],
                "summary":     "Change password",
                "operationId": "changePassword",
                "security":    [{"BearerAuth": []}],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {"$ref": "#/components/schemas/ChangePasswordRequest"}
                        }
                    },
                },
                "responses": {
                    "200": {"description": "Password updated."},
                    "400": {"$ref": "#/components/responses/BadRequest"},
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                },
            }
        },

        # ── uploads ────────────────────────────────────────────────────────────

        "/api/uploads": {
            "post": {
                "tags":        ["Uploads"],
                "summary":     "Upload & auto-parse an Excel or CSV file",
                "operationId": "uploadFile",
                "security":    [{"BearerAuth": []}],
                "description": (
                    "Accepts **multipart/form-data**.\n\n"
                    "The smart header-detection engine automatically identifies the header row. "
                    "You can override it with `force_header_row`.\n\n"
                    "Supported formats: `.xlsx`, `.xls`, `.xlsm`, `.csv`"
                ),
                "requestBody": {
                    "required": True,
                    "content": {
                        "multipart/form-data": {
                            "schema": {
                                "type": "object",
                                "required": ["file"],
                                "properties": {
                                    "file": {
                                        "type":        "string",
                                        "format":      "binary",
                                        "description": "The Excel or CSV file to upload.",
                                    },
                                    "sheet_name": {
                                        "type":        "string",
                                        "description": "Which sheet to parse (Excel only). Defaults to the first/active sheet.",
                                        "example":     "Sales",
                                    },
                                    "force_header_row": {
                                        "type":        "integer",
                                        "description": "0-based row index to use as header (skips auto-detection).",
                                        "example":     2,
                                    },
                                },
                            }
                        }
                    },
                },
                "responses": {
                    "201": {
                        "description": "File parsed and saved successfully.",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "allOf": [
                                        {"$ref": "#/components/schemas/SuccessWrapper"},
                                        {"properties": {"data": {"$ref": "#/components/schemas/UploadSummary"}}},
                                    ]
                                }
                            }
                        },
                    },
                    "400": {"$ref": "#/components/responses/BadRequest"},
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                },
            },
            "get": {
                "tags":        ["Uploads"],
                "summary":     "List all uploads (paginated)",
                "operationId": "listUploads",
                "security":    [{"BearerAuth": []}],
                "parameters": [
                    {"name": "page",      "in": "query", "schema": {"type": "integer", "default": 1},  "description": "Page number (1-based)."},
                    {"name": "page_size", "in": "query", "schema": {"type": "integer", "default": 20}, "description": "Items per page."},
                ],
                "responses": {
                    "200": {
                        "description": "Paginated list of uploads.",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "allOf": [
                                        {"$ref": "#/components/schemas/SuccessWrapper"},
                                        {"properties": {"data": {"$ref": "#/components/schemas/PaginatedUploads"}}},
                                    ]
                                }
                            }
                        },
                    },
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                },
            },
        },

        "/api/uploads/search": {
            "get": {
                "tags":        ["Uploads"],
                "summary":     "Search uploads by filename or sheet name",
                "operationId": "searchUploads",
                "security":    [{"BearerAuth": []}],
                "parameters": [
                    {"name": "q",         "in": "query", "required": True, "schema": {"type": "string"}, "description": "Search query (partial match on filename or sheet name).", "example": "sales"},
                    {"name": "page",      "in": "query", "schema": {"type": "integer", "default": 1}},
                    {"name": "page_size", "in": "query", "schema": {"type": "integer", "default": 20}},
                ],
                "responses": {
                    "200": {
                        "description": "Search results.",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "allOf": [
                                        {"$ref": "#/components/schemas/SuccessWrapper"},
                                        {"properties": {"data": {"$ref": "#/components/schemas/PaginatedUploads"}}},
                                    ]
                                }
                            }
                        },
                    },
                    "400": {"$ref": "#/components/responses/BadRequest"},
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                },
            }
        },

        "/api/uploads/sheets": {
            "post": {
                "tags":        ["Uploads"],
                "summary":     "List sheet names in a workbook (no save)",
                "operationId": "listSheets",
                "security":    [{"BearerAuth": []}],
                "description":  "Use this before uploading to discover which sheets are available.",
                "requestBody": {
                    "required": True,
                    "content": {
                        "multipart/form-data": {
                            "schema": {
                                "type": "object",
                                "required": ["file"],
                                "properties": {
                                    "file": {"type": "string", "format": "binary", "description": "An Excel file (.xlsx / .xls / .xlsm)."},
                                },
                            }
                        }
                    },
                },
                "responses": {
                    "200": {
                        "description": "Sheet names.",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "allOf": [
                                        {"$ref": "#/components/schemas/SuccessWrapper"},
                                        {"properties": {"data": {"$ref": "#/components/schemas/SheetsList"}}},
                                    ]
                                }
                            }
                        },
                    },
                    "400": {"$ref": "#/components/responses/BadRequest"},
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                },
            }
        },

        "/api/uploads/{upload_id}": {
            "get": {
                "tags":        ["Uploads"],
                "summary":     "Get upload metadata & detected headers",
                "operationId": "getUpload",
                "security":    [{"BearerAuth": []}],
                "parameters": [
                    {"name": "upload_id", "in": "path", "required": True, "schema": {"type": "integer"}, "description": "Upload ID.", "example": 1},
                ],
                "responses": {
                    "200": {
                        "description": "Upload metadata (without full row data).",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "allOf": [
                                        {"$ref": "#/components/schemas/SuccessWrapper"},
                                        {"properties": {"data": {"$ref": "#/components/schemas/UploadSummary"}}},
                                    ]
                                }
                            }
                        },
                    },
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                    "404": {"$ref": "#/components/responses/NotFound"},
                },
            },
            "delete": {
                "tags":        ["Uploads"],
                "summary":     "Delete an upload and all its data",
                "operationId": "deleteUpload",
                "security":    [{"BearerAuth": []}],
                "parameters": [
                    {"name": "upload_id", "in": "path", "required": True, "schema": {"type": "integer"}, "example": 1},
                ],
                "responses": {
                    "200": {"description": "Upload deleted."},
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                    "404": {"$ref": "#/components/responses/NotFound"},
                },
            },
        },

        "/api/uploads/{upload_id}/rows": {
            "get": {
                "tags":        ["Uploads"],
                "summary":     "Get rows for an upload (paginated + filterable)",
                "operationId": "getUploadRows",
                "security":    [{"BearerAuth": []}],
                "description": (
                    "Returns paginated rows from the parsed Excel/CSV data.\n\n"
                    "**Column filters**: any query parameter that is NOT `page` or `page_size` "
                    "is treated as a `column=value` equality filter (case-insensitive).\n\n"
                    "Example: `?Department=Engineering&page=1&page_size=50`"
                ),
                "parameters": [
                    {"name": "upload_id", "in": "path",  "required": True, "schema": {"type": "integer"}, "example": 1},
                    {"name": "page",      "in": "query", "schema": {"type": "integer", "default": 1},   "description": "Page number."},
                    {"name": "page_size", "in": "query", "schema": {"type": "integer", "default": 100}, "description": "Rows per page (max 100 recommended)."},
                    {
                        "name": "<column_name>",
                        "in":   "query",
                        "schema": {"type": "string"},
                        "description": "Any column name from the upload's `headers` list — filters rows by equality.",
                        "example": "Department=Engineering",
                    },
                ],
                "responses": {
                    "200": {
                        "description": "Paginated rows.",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "allOf": [
                                        {"$ref": "#/components/schemas/SuccessWrapper"},
                                        {"properties": {"data": {"$ref": "#/components/schemas/PaginatedRows"}}},
                                    ]
                                }
                            }
                        },
                    },
                    "401": {"$ref": "#/components/responses/Unauthorized"},
                    "404": {"$ref": "#/components/responses/NotFound"},
                },
            }
        },
    },
}

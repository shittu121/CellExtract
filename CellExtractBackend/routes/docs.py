"""
routes/docs.py – API documentation endpoints (Swagger UI + OpenAPI spec).

Routes
──────
  GET /api/openapi.json  – Raw OpenAPI 3.0 spec
  GET /docs              – Swagger UI
"""
from flask import Blueprint, jsonify, render_template_string

from swagger_spec import SPEC

docs_bp = Blueprint("docs", __name__)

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


@docs_bp.get("/api/openapi.json")
def openapi_spec():
    """Serve the raw OpenAPI 3.0 JSON spec."""
    return jsonify(SPEC)


@docs_bp.get("/docs")
def swagger_ui():
    """Serve the Swagger UI for interactive API exploration."""
    return render_template_string(_SWAGGER_UI)

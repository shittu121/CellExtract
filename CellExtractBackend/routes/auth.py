"""
routes/auth.py – Authentication endpoints.

Routes
──────
  POST  /api/auth/register
  POST  /api/auth/login
  GET   /api/auth/me        *
  PUT   /api/auth/password  *
"""
from flask import Blueprint, request
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required

import auth_db
from .helpers import ok, err

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    """Register a new user account."""
    body     = request.get_json(silent=True) or {}
    email    = body.get("email", "").strip()
    password = body.get("password", "")

    if not email or not password:
        return err("email and password are required.")

    try:
        user = auth_db.register_user(email, password)
    except auth_db.AuthError as exc:
        return err(str(exc), exc.status)

    token = create_access_token(identity=user["id"])
    return ok({"user": user, "access_token": token}, 201)


@auth_bp.post("/login")
def login():
    """Authenticate and receive a JWT access token."""
    body     = request.get_json(silent=True) or {}
    email    = body.get("email", "").strip()
    password = body.get("password", "")

    if not email or not password:
        return err("email and password are required.")

    try:
        user = auth_db.login_user(email, password)
    except auth_db.AuthError as exc:
        return err(str(exc), exc.status)

    token = create_access_token(identity=user["id"])
    return ok({"user": user, "access_token": token})


@auth_bp.get("/me")
@jwt_required()
def me():
    """Return the currently authenticated user's profile."""
    user_id = get_jwt_identity()
    user = auth_db.get_user_by_id(user_id)
    if not user:
        return err("User not found.", 404)
    return ok(user)


@auth_bp.put("/password")
@jwt_required()
def change_password():
    """Change the authenticated user's password."""
    user_id = get_jwt_identity()
    body    = request.get_json(silent=True) or {}
    old_pw  = body.get("old_password", "")
    new_pw  = body.get("new_password", "")

    if not old_pw or not new_pw:
        return err("old_password and new_password are required.")

    try:
        auth_db.update_password(user_id, old_pw, new_pw)
    except auth_db.AuthError as exc:
        return err(str(exc), exc.status)

    return ok({"message": "Password updated successfully."})

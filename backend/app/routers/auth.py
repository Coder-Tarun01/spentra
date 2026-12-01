"""Authentication router: register, login, password verification, change password, and forgot password."""

from __future__ import annotations

import secrets
import time
from fastapi import APIRouter, HTTPException, status

from ..dependencies import CurrentUser, DbSession
from ..schemas import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    ResetPasswordRequest,
    SetPasswordRequest,
    UserOut,
    UserRegister,
    VerifyPasswordRequest,
)
from ..services.users import create_user, get_user_by_email
from ..utils.security import hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])

# In-memory OTP storage for forgot-password: email -> {"otp": "123456", "expires_at": float}
_OTP_STORE: dict[str, dict] = {}


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: DbSession) -> AuthResponse:
    """Register a new user with email and password."""
    normalized_email = payload.email.strip().lower()
    if get_user_by_email(db, normalized_email) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    hashed = hash_password(payload.password)
    user = create_user(
        db,
        name=payload.name,
        email=normalized_email,
        hashed_password=hashed,
        monthly_salary=payload.monthly_salary,
    )
    return AuthResponse(
        user=UserOut.model_validate(user),
        message="Account created successfully",
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: DbSession) -> AuthResponse:
    """Log in with email and password."""
    normalized_email = payload.email.strip().lower()
    user = get_user_by_email(db, normalized_email)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if user.hashed_password is not None:
        if not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )
    else:
        # User exists without a password (e.g. initial seed user)
        # First login establishes the user's password
        user.hashed_password = hash_password(payload.password)
        db.add(user)
        db.commit()
        db.refresh(user)

    return AuthResponse(
        user=UserOut.model_validate(user),
        message="Logged in successfully",
    )


@router.post("/verify-password")
def verify_user_password(
    payload: VerifyPasswordRequest,
    db: DbSession,
    user: CurrentUser,
) -> dict:
    """Verify password for the currently active user (used as biometric fallback)."""
    target_user = user
    if payload.email:
        found = get_user_by_email(db, payload.email.strip().lower())
        if found:
            target_user = found

    if target_user.hashed_password is not None:
        if not verify_password(payload.password, target_user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect password",
            )
    else:
        # User has no password set yet; establish this password
        target_user.hashed_password = hash_password(payload.password)
        db.add(target_user)
        db.commit()
        db.refresh(target_user)

    return {
        "valid": True,
        "message": "Password verified successfully",
        "user": UserOut.model_validate(target_user).model_dump(),
    }


@router.post("/set-password")
@router.post("/change-password")
def change_password(
    payload: SetPasswordRequest,
    user: CurrentUser,
    db: DbSession,
) -> dict[str, str]:
    """Change or set password for the currently logged in user."""
    if user.hashed_password is not None:
        if not payload.current_password or not verify_password(
            payload.current_password, user.hashed_password
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password does not match",
            )
        if payload.current_password.strip() == payload.new_password.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="New password must be different from current password.",
            )

    user.hashed_password = hash_password(payload.new_password)
    db.add(user)
    db.commit()
    return {"status": "ok", "message": "Password updated successfully"}


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    db: DbSession,
) -> dict[str, str | int]:
    """Request a password reset OTP for the given account email."""
    normalized_email = payload.email.strip().lower()
    user = get_user_by_email(db, normalized_email)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No Spentra account was found with this email address.",
        )

    # Generate 6-digit OTP code valid for 15 minutes
    otp = f"{secrets.randbelow(900000) + 100000}"
    expires_at = time.time() + 900  # 15 minutes

    _OTP_STORE[normalized_email] = {
        "otp": otp,
        "expires_at": expires_at,
    }

    return {
        "status": "ok",
        "message": "Verification code generated successfully.",
        "otp": otp,
        "expires_in_minutes": 15,
    }


@router.post("/reset-password")
def reset_password(
    payload: ResetPasswordRequest,
    db: DbSession,
) -> dict[str, str]:
    """Reset account password using the 6-digit verification code."""
    normalized_email = payload.email.strip().lower()
    record = _OTP_STORE.get(normalized_email)

    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No verification code was requested for this email, or it has expired.",
        )

    if time.time() > record["expires_at"]:
        _OTP_STORE.pop(normalized_email, None)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code has expired. Please request a new code.",
        )

    if payload.otp.strip() != record["otp"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification code. Please check and try again.",
        )

    user = get_user_by_email(db, normalized_email)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    user.hashed_password = hash_password(payload.new_password)
    db.add(user)
    db.commit()

    # Clear OTP
    _OTP_STORE.pop(normalized_email, None)

    return {
        "status": "ok",
        "message": "Password reset successfully! You can now sign in with your new password.",
    }

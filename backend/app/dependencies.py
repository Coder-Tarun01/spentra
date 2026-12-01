"""FastAPI dependencies shared by the routers."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from .database import get_db
from .models import User
from .services.users import get_or_create_default_user, get_user

DbSession = Annotated[Session, Depends(get_db)]


def get_current_user(
    db: DbSession,
    x_user_id: Annotated[int | None, Header(alias="X-User-Id")] = None,
) -> User:
    """Resolve the acting user.

    Spentra ships without authentication for the demo: the client may send an
    ``X-User-Id`` header to act on behalf of a specific account, otherwise the
    bootstrap account is used.
    """
    if x_user_id is not None:
        user = get_user(db, x_user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"User {x_user_id} not found",
            )
        return user
    return get_or_create_default_user(db)


CurrentUser = Annotated[User, Depends(get_current_user)]

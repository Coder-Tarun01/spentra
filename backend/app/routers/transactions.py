"""Transaction CRUD endpoints."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, HTTPException, Query, status

from ..dependencies import CurrentUser, DbSession
from ..schemas import (
    CategoryOut,
    MessageOut,
    TransactionCreate,
    TransactionFilters,
    TransactionListOut,
    TransactionOut,
    TransactionUpdate,
)
from ..services import analytics
from ..services.categories import DEFAULT_CATEGORIES
import asyncio
from ..services.websocket_manager import ws_manager
from ..services.transactions import (
    create_transaction,
    delete_transaction,
    get_transaction,
    update_transaction,
)

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("/categories", response_model=list[CategoryOut])
def list_categories() -> list[CategoryOut]:
    """Return the category catalogue used by the mobile pickers."""
    return list(DEFAULT_CATEGORIES)


@router.get("", response_model=TransactionListOut)
def list_transactions(
    db: DbSession,
    user: CurrentUser,
    q: str | None = Query(default=None, description="Free text search on title/category"),
    category: str | None = Query(default=None, description="Exact category filter"),
    type: str | None = Query(default=None, pattern="^(income|expense)$"),
    start_date: date | None = Query(default=None, description="Inclusive ISO start date"),
    end_date: date | None = Query(default=None, description="Inclusive ISO end date"),
    limit: int | None = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> TransactionListOut:
    """List transactions (newest first) with search, category and date filters."""
    items, total, income, expense = analytics.filter_transactions(
        db,
        user.id,
        search=q,
        category=category,
        transaction_type=type,
        start_date=start_date,
        end_date=end_date,
        limit=limit,
        offset=offset,
    )
    return TransactionListOut(
        items=[TransactionOut.model_validate(item) for item in items],
        total=total,
        total_income=income,
        total_expense=expense,
        net=round(income - expense, 2),
        filters=TransactionFilters(
            search=q,
            category=category,
            type=type,  # type: ignore[arg-type]
            start_date=start_date,
            end_date=end_date,
        ),
    )


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def add_transaction(
    payload: TransactionCreate, db: DbSession, user: CurrentUser
) -> TransactionOut:
    """Create a new income or expense transaction."""
    transaction = create_transaction(db, user, payload)
    try:
        asyncio.create_task(ws_manager.broadcast({"event": "transaction_created", "id": transaction.id, "user_id": user.id}))
    except Exception:
        pass
    return TransactionOut.model_validate(transaction)


@router.get("/{transaction_id}", response_model=TransactionOut)
def read_transaction(
    transaction_id: int, db: DbSession, user: CurrentUser
) -> TransactionOut:
    """Fetch a single transaction."""
    transaction = get_transaction(db, user, transaction_id)
    if transaction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found"
        )
    return TransactionOut.model_validate(transaction)


@router.patch("/{transaction_id}", response_model=TransactionOut)
def patch_transaction(
    transaction_id: int,
    payload: TransactionUpdate,
    db: DbSession,
    user: CurrentUser,
) -> TransactionOut:
    """Partially update a transaction."""
    transaction = get_transaction(db, user, transaction_id)
    if transaction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found"
        )
    updated = update_transaction(db, transaction, payload)
    try:
        asyncio.create_task(ws_manager.broadcast({"event": "transaction_updated", "id": transaction.id, "user_id": user.id}))
    except Exception:
        pass
    return TransactionOut.model_validate(updated)


@router.delete("/{transaction_id}", response_model=MessageOut)
def remove_transaction(
    transaction_id: int, db: DbSession, user: CurrentUser
) -> MessageOut:
    """Delete a transaction."""
    transaction = get_transaction(db, user, transaction_id)
    if transaction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found"
        )
    delete_transaction(db, transaction)
    try:
        asyncio.create_task(ws_manager.broadcast({"event": "transaction_deleted", "id": transaction_id, "user_id": user.id}))
    except Exception:
        pass
    return MessageOut(message=f"Transaction {transaction_id} deleted")

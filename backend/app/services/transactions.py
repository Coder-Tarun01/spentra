"""Transaction create / update / delete helpers."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Transaction, User
from ..schemas import TransactionCreate, TransactionUpdate
from ..utils.time import now_local


def get_transaction(db: Session, user: User, transaction_id: int) -> Transaction | None:
    """Fetch one transaction that belongs to ``user``."""
    query = (
        select(Transaction)
        .where(Transaction.id == transaction_id)
        .where(Transaction.user_id == user.id)
    )
    return db.execute(query).scalars().first()


def create_transaction(
    db: Session, user: User, payload: TransactionCreate
) -> Transaction:
    """Insert a new income/expense entry."""
    transaction = Transaction(
        user_id=user.id,
        title=payload.title.strip(),
        amount=Decimal(str(round(float(payload.amount), 2))),
        category=payload.category.strip().title(),
        type=payload.type,
        date=payload.date or now_local(),
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


def update_transaction(
    db: Session, transaction: Transaction, payload: TransactionUpdate
) -> Transaction:
    """Apply a partial update to ``transaction``."""
    data = payload.model_dump(exclude_unset=True, exclude_none=True)
    if "title" in data:
        transaction.title = str(data["title"]).strip()
    if "category" in data:
        transaction.category = str(data["category"]).strip().title()
    if "amount" in data:
        transaction.amount = Decimal(str(round(float(data["amount"]), 2)))
    if "type" in data:
        transaction.type = str(data["type"])
    if "date" in data:
        transaction.date = data["date"]

    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


def delete_transaction(db: Session, transaction: Transaction) -> None:
    """Remove ``transaction`` from the database."""
    db.delete(transaction)
    db.commit()

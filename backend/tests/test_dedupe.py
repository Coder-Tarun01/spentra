"""Duplicate protection for ``POST /api/transactions``.

SMS imports are idempotent because they send a ``source_ref``: a fingerprint of
the message that produced the transaction. Scanning the inbox twice - or the
native background receiver racing with the JS importer - therefore leaves exactly
one row, while genuinely different payments are never merged.
"""

from __future__ import annotations

from app.models import Transaction

BASE: dict[str, object] = {
    "title": "Upi To Inti Tarun Sai",
    "amount": 330,
    "category": "Other",
    "type": "expense",
    "date": "2026-07-26T17:00:31.419",
    "source_ref": "1793385031419|-VM-HDFCBK|Sent Rs.330.00 from HDFC",
}


def _post(client, **overrides):
    payload = dict(BASE)
    payload.update(overrides)
    response = client.post("/api/transactions", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def _count(db, user) -> int:
    return db.query(Transaction).filter(Transaction.user_id == user.id).count()


def test_same_source_message_is_stored_once(client, db, user):
    first = _post(client)
    second = _post(client)  # inbox re-scan
    third = _post(client)  # background receiver retry

    assert first["id"] == second["id"] == third["id"]
    assert _count(db, user) == 1


def test_resolved_contact_name_does_not_duplicate(client, db, user):
    merchant = _post(client, title="Upi Payment")
    person = _post(client, title="Inti Tarun Sai Kumar")

    assert merchant["id"] == person["id"]
    assert _count(db, user) == 1


def test_different_messages_with_the_same_amount_are_both_kept(client, db, user):
    _post(client, title="Swiggy Food Delivery", source_ref="sms-1")
    _post(client, title="D-Mart Groceries", source_ref="sms-2")

    assert _count(db, user) == 2


def test_manual_entries_without_a_reference_are_never_merged(client, db, user):
    first = _post(client, source_ref=None)
    second = _post(client, source_ref=None)

    assert first["id"] != second["id"]
    assert _count(db, user) == 2


def test_same_instant_different_amounts_are_kept(client, db, user):
    _post(client, amount=330, source_ref="sms-a")
    _post(client, amount=331, source_ref="sms-b")

    assert _count(db, user) == 2


def test_reference_is_scoped_per_user(client, db, user):
    _post(client)
    other = client.post(
        "/api/users",
        json={"name": "Second User", "email": "second@spentra.app", "monthly_salary": 1000},
    ).json()

    response = client.post(
        "/api/transactions", json=BASE, headers={"X-User-Id": str(other["id"])}
    )

    assert response.status_code == 201
    assert response.json()["user_id"] == other["id"]
    assert _count(db, user) == 1

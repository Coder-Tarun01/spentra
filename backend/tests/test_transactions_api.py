"""Tests for the transaction CRUD endpoints and filters."""

from __future__ import annotations

from datetime import timedelta


def _create(client, **overrides):
    payload = {
        "title": "Swiggy Food Delivery",
        "amount": 450,
        "category": "Food",
        "type": "expense",
    }
    payload.update(overrides)
    response = client.post("/api/transactions", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def test_create_expense(client):
    body = _create(client)
    assert body["title"] == "Swiggy Food Delivery"
    assert body["amount"] == 450.0
    assert body["category"] == "Food"
    assert body["type"] == "expense"
    assert body["date"] is not None


def test_create_income(client):
    body = _create(
        client, title="Freelance Project", amount=5000, category="Freelance", type="income"
    )
    assert body["type"] == "income"
    assert body["amount"] == 5000.0


def test_create_requires_positive_amount(client):
    response = client.post(
        "/api/transactions",
        json={"title": "Bad", "amount": 0, "category": "Food", "type": "expense"},
    )
    assert response.status_code == 422


def test_create_rejects_blank_title(client):
    response = client.post(
        "/api/transactions",
        json={"title": "   ", "amount": 10, "category": "Food", "type": "expense"},
    )
    assert response.status_code == 422


def test_create_rejects_unknown_type(client):
    response = client.post(
        "/api/transactions",
        json={"title": "Bad", "amount": 10, "category": "Food", "type": "transfer"},
    )
    assert response.status_code == 422


def test_list_returns_newest_first_with_totals(client):
    _create(client, title="Older", amount=100)
    _create(client, title="Newer", amount=200, type="income", category="Freelance")

    body = client.get("/api/transactions").json()
    assert body["total"] == 2
    assert body["total_expense"] == 100.0
    assert body["total_income"] == 200.0
    assert body["net"] == 100.0
    assert [item["title"] for item in body["items"]] == ["Newer", "Older"]


def test_search_filter_matches_title(client):
    _create(client, title="Swiggy Food Delivery")
    _create(client, title="D-Mart Groceries", category="Groceries")

    body = client.get("/api/transactions", params={"q": "swiggy"}).json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Swiggy Food Delivery"
    assert body["filters"]["search"] == "swiggy"


def test_search_filter_matches_category(client):
    _create(client, title="D-Mart Groceries", category="Groceries")
    _create(client, title="HP Petrol Pump", category="Transport")

    body = client.get("/api/transactions", params={"q": "transport"}).json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "HP Petrol Pump"


def test_category_filter(client):
    _create(client, category="Food")
    _create(client, title="HP Petrol Pump", category="Transport")

    body = client.get("/api/transactions", params={"category": "food"}).json()
    assert body["total"] == 1
    assert body["items"][0]["category"] == "Food"


def test_type_filter(client):
    _create(client, type="expense")
    _create(client, type="income", category="Freelance", title="Salary")

    body = client.get("/api/transactions", params={"type": "income"}).json()
    assert body["total"] == 1
    assert body["items"][0]["type"] == "income"


def test_date_range_filter(client, today):
    _create(client, title="Today", amount=10)
    _create(
        client,
        title="Yesterday",
        amount=20,
        date=(today - timedelta(days=1)).isoformat() + "T14:00:00",
    )

    body = client.get(
        "/api/transactions",
        params={"start_date": today.isoformat(), "end_date": today.isoformat()},
    ).json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Today"


def test_limit_and_offset(client):
    for index in range(5):
        _create(client, title=f"Item {index}", amount=10 + index)

    body = client.get("/api/transactions", params={"limit": 2}).json()
    assert body["total"] == 5
    assert len(body["items"]) == 2

    second_page = client.get("/api/transactions", params={"limit": 2, "offset": 2}).json()
    assert len(second_page["items"]) == 2
    assert second_page["items"][0]["id"] != body["items"][0]["id"]


def test_get_single_transaction(client):
    created = _create(client)
    response = client.get(f"/api/transactions/{created['id']}")
    assert response.status_code == 200
    assert response.json()["id"] == created["id"]


def test_get_unknown_transaction_returns_404(client):
    assert client.get("/api/transactions/4242").status_code == 404


def test_patch_transaction(client):
    created = _create(client)
    response = client.patch(
        f"/api/transactions/{created['id']}", json={"amount": 500, "category": "Bills"}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["amount"] == 500.0
    assert body["category"] == "Bills"
    assert body["title"] == "Swiggy Food Delivery"


def test_delete_transaction(client):
    created = _create(client)
    response = client.delete(f"/api/transactions/{created['id']}")
    assert response.status_code == 200
    assert "deleted" in response.json()["message"]
    assert client.get("/api/transactions").json()["total"] == 0


def test_categories_catalogue(client):
    response = client.get("/api/transactions/categories")
    assert response.status_code == 200
    names = [item["name"] for item in response.json()]
    assert "Food" in names
    assert "Salary" in names
    assert "Other" in names


def test_transactions_are_scoped_per_user(client, db):
    other = client.post(
        "/api/users",
        json={"name": "Second User", "email": "second@spentra.app", "monthly_salary": 1000},
    ).json()
    _create(client, title="Mine")
    _create(client, title="Theirs")

    from app.models import Transaction

    theirs = db.query(Transaction).filter(Transaction.title == "Theirs").one()
    theirs.user_id = other["id"]
    db.commit()

    body = client.get("/api/transactions").json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Mine"

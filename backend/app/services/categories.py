"""Category catalogue used by the mobile client pickers."""

from __future__ import annotations

from ..schemas import CategoryOut

# Icon keys map 1:1 to the Phosphor icon names used by the React Native app.
DEFAULT_CATEGORIES: tuple[CategoryOut, ...] = (
    CategoryOut(name="Food", type="expense", icon="fork-knife"),
    CategoryOut(name="Groceries", type="expense", icon="shopping-bag"),
    CategoryOut(name="Bills", type="expense", icon="receipt"),
    CategoryOut(name="Transport", type="expense", icon="gas-pump"),
    CategoryOut(name="Shopping", type="expense", icon="bag"),
    CategoryOut(name="Entertainment", type="expense", icon="film-slate"),
    CategoryOut(name="Health", type="expense", icon="first-aid"),
    CategoryOut(name="Rent", type="expense", icon="house"),
    CategoryOut(name="Education", type="expense", icon="book-open"),
    CategoryOut(name="Salary", type="income", icon="arrow-down-left"),
    CategoryOut(name="Freelance", type="income", icon="arrow-down-left"),
    CategoryOut(name="Investment", type="income", icon="chart-line-up"),
    CategoryOut(name="Other", type="both", icon="wallet"),
)

CATEGORY_NAMES: tuple[str, ...] = tuple(category.name for category in DEFAULT_CATEGORIES)


def category_exists(name: str) -> bool:
    """Case insensitive lookup of a category name."""
    return name.strip().lower() in {name_.lower() for name_ in CATEGORY_NAMES}


def default_category_for(transaction_type: str) -> str:
    """Fallback category for a transaction type."""
    return "Salary" if transaction_type == "income" else "Other"

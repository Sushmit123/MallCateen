"""Allowed values for the VARCHAR status columns (enforced by CHECK constraints)."""

USER_TYPES = ("SINGLE", "KHATA")
COMPANY_STATUSES = ("ACTIVE", "BLOCKED", "PENDING")
CATEGORIES = ("CHAI", "COFFEE", "SNACKS", "LUNCH", "COLD_DRINKS")
PAYMENT_MODES = ("KHATA", "UPI", "CASH")
PAYMENT_STATUSES = ("PENDING", "PAID", "ON_TAB")
ORDER_STATUSES = ("PENDING", "BREWING", "READY", "COMPLETED", "CANCELLED")
ENTRY_TYPES = ("DEBIT", "CREDIT")
RECEIPT_STATUSES = ("PENDING", "SENT", "PAID")


def one_of(column: str, values: tuple[str, ...]) -> str:
    return f"{column} IN ({', '.join(repr(v) for v in values)})"

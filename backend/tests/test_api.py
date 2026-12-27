from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, time
from types import SimpleNamespace

import pytest

from app.core.config import settings
from app.services.settings_service import minutes_to_close


def order(client, headers, menu, mode, *lines):
    return client.post("/api/orders", headers=headers, json={
        "payment_mode": mode, "items": [{"menu_item_id": menu[n]["id"], "quantity": q} for n, q in lines]})


def tab(client, headers):
    return client.get("/api/me", headers=headers).json()["company"]


def ledger_is_consistent(client, admin, company_id, balance):
    rows = client.get(f"/api/khata/companies/{company_id}/transactions?limit=500", headers=admin).json()
    signed = sum(r["amount"] if r["entry_type"] == "DEBIT" else -r["amount"] for r in rows)
    return rows[0]["balance_after"] == balance and signed == pytest.approx(balance)


def move(client, admin, order_id, status):
    return client.patch(f"/api/orders/{order_id}/status", headers=admin, json={"order_status": status})


def test_access_control(client, rahul, admin):
    assert client.get("/api/orders/live").status_code == 401
    assert client.get("/api/orders/live", headers=rahul).status_code == 403
    assert client.get("/api/me", headers=admin).status_code == 403
    assert client.post("/api/auth/admin/login", json={"email": "admin@test.example", "password": "x"}).status_code == 401
    bad = {"company_name": "Initech", "access_name": "TC-204", "password": "Chai@123"}
    assert client.post("/api/auth/khata/login", json=bad).status_code == 401


def test_otp_signup_and_cash_order(client, admin, menu):
    sent = client.post("/api/auth/otp/request", json={"mobile_number": "98111 22233"}).json()
    assert sent["is_new_user"]
    body = {"mobile_number": "+919811122233", "otp": sent["dev_otp"]}
    assert client.post("/api/auth/otp/verify", json=body).status_code == 400  # name needed
    wrong = {**body, "full_name": "Test Person", "otp": "abc"}
    assert client.post("/api/auth/otp/verify", json=wrong).status_code == 400
    done = client.post("/api/auth/otp/verify", json={**body, "full_name": "Test Person"})
    assert done.status_code == 200 and done.json()["user"]["user_type"] == "SINGLE"
    assert client.post("/api/auth/otp/verify", json=body).status_code == 400  # single use
    me = {"Authorization": f"Bearer {done.json()['access_token']}"}

    assert order(client, me, menu, "KHATA", ("Filter Coffee", 1)).status_code == 400
    placed = order(client, me, menu, "UPI", ("Filter Coffee", 2)).json()
    assert placed["total_amount"] == 70 and placed["payment_status"] == "PENDING"
    assert move(client, admin, placed["id"], "READY").status_code == 400  # cannot skip brewing
    for status in ("BREWING", "READY", "COMPLETED"):
        assert move(client, admin, placed["id"], status).status_code == 200
    assert client.get(f"/api/orders/mine/{placed['id']}", headers=me).json()["payment_status"] == "PAID"

    client.patch(f"/api/users/{done.json()['user']['id']}", headers=admin, json={"is_blocked": True})
    assert client.get("/api/me", headers=me).status_code == 401


def test_khata_charge_cancel_and_limits(client, rahul, admin, menu):
    before = tab(client, rahul)["current_balance"]
    placed = order(client, rahul, menu, "KHATA", ("Special Masala Chai", 2), ("Filter Coffee", 1)).json()
    company = tab(client, rahul)
    assert placed["payment_status"] == "ON_TAB" and company["current_balance"] == before + 85
    assert ledger_is_consistent(client, admin, company["id"], before + 85)

    assert client.post(f"/api/orders/mine/{placed['id']}/cancel", headers=rahul).status_code == 200
    assert client.post(f"/api/orders/mine/{placed['id']}/cancel", headers=rahul).status_code == 400
    assert tab(client, rahul)["current_balance"] == before
    assert ledger_is_consistent(client, admin, company["id"], before)

    client.patch("/api/me", headers=rahul, json={"auto_deduct_limit": 1})
    assert "monthly" in order(client, rahul, menu, "KHATA", ("Filter Coffee", 1)).json()["detail"]
    client.patch("/api/me", headers=rahul, json={"auto_deduct_limit": None})
    url = f"/api/companies/{company['id']}"
    client.patch(url, headers=admin, json={"credit_limit": before})
    assert "credit limit" in order(client, rahul, menu, "KHATA", ("Filter Coffee", 1)).json()["detail"]
    client.patch(url, headers=admin, json={"credit_limit": 10000})


def test_simultaneous_khata_orders_never_lose_a_charge(client, rahul, admin, menu):
    before = tab(client, rahul)["current_balance"]
    with ThreadPoolExecutor(8) as pool:
        codes = [f.result().status_code for f in
                 [pool.submit(order, client, rahul, menu, "KHATA", ("Special Masala Chai", 1)) for _ in range(8)]]
    assert codes == [201] * 8
    company = tab(client, rahul)
    assert company["current_balance"] == before + 200
    assert ledger_is_consistent(client, admin, company["id"], before + 200)


def test_payment_settles_tab(client, admin):
    company = next(c for c in client.get("/api/companies", headers=admin).json() if c["company_name"].startswith("Initech"))
    url, balance = f"/api/khata/companies/{company['id']}/payments", company["current_balance"]
    assert client.post(url, headers=admin, json={"amount": balance + 1}).status_code == 400
    assert client.post(url, headers=admin, json={"amount": 100}).json()["balance_after"] == balance - 100
    assert client.post(url, headers=admin, json={"amount": balance - 100}).json()["balance_after"] == 0
    assert ledger_is_consistent(client, admin, company["id"], 0)


def test_receipt_and_pdfs(client, rahul, admin):
    company_id = tab(client, rahul)["id"]
    today = datetime.now(settings.tz).date().isoformat()
    body = {"company_id": company_id, "from_date": "2020-01-01", "to_date": today}
    preview = client.get("/api/khata/receipts/preview", headers=admin, params=body).json()
    assert preview["total_amount_due"] == pytest.approx(sum(line["amount"] for line in preview["lines"]))
    receipt = client.post("/api/khata/receipts", headers=admin, json=body).json()
    assert receipt["total_amount_due"] == preview["total_amount_due"] and receipt["status"] == "PENDING"
    assert receipt["whatsapp_link"].startswith("https://wa.me/9198")
    sent = client.post(f"/api/khata/receipts/{receipt['id']}/sent", headers=admin, json={"channel": "whatsapp"}).json()
    assert sent["status"] == "SENT" and sent["sent_via_whatsapp"] and not sent["sent_via_sms"]
    for url, params in (("/api/khata/receipts/pdf", body), ("/api/khata/ledger.pdf", {}), ("/api/analytics/report.pdf", {})):
        r = client.get(url, headers=admin, params=params)
        assert r.status_code == 200 and r.content.startswith(b"%PDF"), url


def test_closed_canteen_and_stock(client, rahul, admin, menu):
    client.patch("/api/settings", headers=admin, json={"is_open": False})
    assert order(client, rahul, menu, "CASH", ("Cola", 1)).status_code == 409
    client.patch("/api/settings", headers=admin, json={"is_open": True})
    client.patch(f"/api/menu/{menu['Cola']['id']}", headers=admin, json={"is_in_stock": False})
    assert "sold out" in order(client, rahul, menu, "CASH", ("Cola", 1)).json()["detail"]


def test_menu_admin(client, admin, menu):
    prices = {m["name"]: m["price"] for m in client.post("/api/menu/bulk-price", headers=admin, json={
        "categories": ["CHAI"], "mode": "PERCENT", "value": 10}).json()}
    assert prices["Special Masala Chai"] == 28 and prices["Lemon Tea"] == 22
    # an item that was already ordered can still be deleted; history keeps its name
    assert client.delete(f"/api/menu/{menu['Vada Pav']['id']}", headers=admin).status_code == 204
    assert client.patch(f"/api/menu/{menu['Cola']['id']}", headers=admin, json={"price": None}).status_code == 422


def test_profile_and_customers(client, rahul, admin):
    assert client.patch("/api/me", headers=rahul, json={"access_name": "MS-101"}).status_code == 409
    assert client.patch("/api/me", headers=rahul, json={"favorite_tea": "Lemon Tea"}).json()["favorite_tea"] == "Lemon Tea"
    wrong = {"current_password": "nope", "new_password": "Newpass1"}
    assert client.post("/api/me/password", headers=rahul, json=wrong).status_code == 400
    assert client.get("/api/me/khata", headers=rahul).status_code == 200
    request = {"company_name": "New Shop", "contact_phone": "9812345678"}
    assert client.post("/api/companies/request", json=request).status_code == 201
    assert client.post("/api/companies/request", json=request).status_code == 409
    found = client.get("/api/users", headers=admin, params={"search": "98765 43210"}).json()
    assert found["total"] == 1
    assert client.get("/api/users/stats", headers=admin).json()["khata_users"] > 50


@pytest.mark.parametrize("name", ["today", "yesterday", "last7", "month"])
def test_analytics(client, admin, name):
    data = client.get("/api/analytics", headers=admin, params={"range": name}).json()
    assert sum(p["orders"] for p in data["payments"]) == data["orders"]
    assert client.get("/api/analytics/dashboard", headers=admin).status_code == 200


def test_closing_time_logic():
    at = lambda h, m=0: datetime(2026, 1, 5, h, m, tzinfo=settings.tz)
    day = SimpleNamespace(open_time=time(10), close_time=time(21, 30))
    assert minutes_to_close(day, at(21, 15)) == 15
    assert minutes_to_close(day, at(21, 30)) is None and minutes_to_close(day, at(9, 59)) is None
    night = SimpleNamespace(open_time=time(18), close_time=time(2))
    assert minutes_to_close(night, at(1)) == 60 and minutes_to_close(night, at(3)) is None

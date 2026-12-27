"""Demo companies, customers, ~45 days of orders and a matching Khata ledger."""

import random
from datetime import datetime, time, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.models import Company, KhataLedgerTransaction, MenuItem, Order, OrderItem, User
from app.services import clock

# name, location, manager, phone, email, limit, staff, access prefix
COMPANIES = [
    ("TechCorp Pvt Ltd", "Floor 3, Mall IT Wing", "Anjali Verma", "+919876511111", "accounts@techcorp.example", 10000, 14, "TC"),
    ("Initech Software", "Floor 4, Mall IT Wing", "Peter Dsouza", "+919876522222", "billing@initech.example", 8000, 12, "IN"),
    ("Mall Security Team", "Ground Floor, Gate 1", "Ramesh Yadav", "+919876533333", "security@mall.example", 5000, 9, "MS"),
    ("PixelCraft Studio", "Floor 2, Shop 210", "Meera Nair", "+919876544444", "hello@pixelcraft.example", 6000, 6, "PC"),
    ("Glow Salon & Spa", "Floor 1, Shop 118", "Kavita Rao", "+919876555555", None, 4000, 5, "GS"),
    ("CineMax Mall Theatre", "Floor 5", "Arjun Mehta", "+919876566666", "ops@cinemax.example", 7000, 7, "CM"),
    ("BookNook Store", "Floor 1, Shop 104", "Farah Khan", "+919876577777", None, 3000, 4, "BN"),
    ("FitZone Gym", "Floor 4, Shop 402", "Vikram Singh", "+919876588888", "desk@fitzone.example", 5000, 5, "FZ"),
]
PENDING_COMPANY = ("Star Retail Mall Shop #42", "Floor 2, Shop 242", "Deepak Jain", "+919876599999")
KNOWN_STAFF = {("TC", 0): ("Rahul Sharma", "TC-204", "+919876543210"), ("MS", 0): ("Amit Kumar", "MS-101", "+919876543211")}
SINGLES = ["Sneha Kapoor", "Preeti Joshi", "Karan Malhotra", "Divya Iyer", "Rohan Das", "Nisha Gupta", "Aditya Roy",
           "Pooja Shah", "Manish Tiwari", "Riya Sen", "Suresh Pillai", "Tanvi Kulkarni", "Imran Sheikh", "Lakshmi Menon",
           "Gaurav Bhatt", "Simran Kaur"]
FIRST = ["Aarav", "Isha", "Kabir", "Neha", "Yash", "Anita", "Dev", "Swati", "Nikhil", "Komal", "Sahil", "Payal", "Varun", "Jyoti"]
LAST = ["Patel", "Reddy", "Mishra", "Chopra", "Bose", "Naik", "Saxena", "Thomas", "Pawar", "Ghosh"]
WEIGHTS = {"Special Masala Chai": 30, "Hot Crispy Samosa": 22, "Filter Coffee": 12, "Without-Sugar Chai": 9,
           "Special Adrak Chai": 9, "Special Veg Lunch Thali": 8, "Indori Poha": 6, "Vada Pav": 6}
HOURS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
HOUR_WEIGHTS = [16, 10, 6, 14, 8, 9, 20, 14, 8, 5, 3]
HISTORY_DAYS = 45


class Builder:
    def __init__(self, db: Session):
        self.db = db
        self.rng = random.Random(42)
        self.menu = {m.name: m for m in db.query(MenuItem)}
        self.names = list(self.menu)
        self.weights = [WEIGHTS.get(n, 2) for n in self.names]
        self.companies: list[Company] = []
        self.staff: dict = {}
        self.singles: list[User] = []

    def people(self) -> None:
        khata_password = hash_password(settings.seed_khata_password)
        serial = 0
        for name, wing, manager, phone, email, limit, staff_count, prefix in COMPANIES:
            company = Company(company_name=name, wing_or_location=wing, manager_name=manager, contact_phone=phone,
                              billing_email=email, credit_limit=Decimal(limit), current_balance=Decimal(0))
            self.db.add(company)
            self.db.flush()
            self.companies.append(company)
            members = []
            for i in range(staff_count):
                full_name, access, mobile = KNOWN_STAFF.get((prefix, i), (
                    f"{FIRST[(i * 3 + serial) % len(FIRST)]} {LAST[(i + serial) % len(LAST)]}",
                    f"{prefix}-{301 + i}", f"+9190000{serial:05d}"))
                members.append(User(company_id=company.id, user_type="KHATA", full_name=full_name, access_name=access,
                                    mobile_number=mobile, password_hash=khata_password))
                serial += 1
            self.db.add_all(members)
            self.staff[company] = members
        rahul = self.staff[self.companies[0]][0]
        rahul.auto_deduct_limit = Decimal(2500)
        rahul.favorite_tea, rahul.favorite_snack = "Special Adrak Chai (2 sugars)", "Hot Crispy Samosa"
        name, wing, manager, phone = PENDING_COMPANY
        self.db.add(Company(company_name=name, wing_or_location=wing, manager_name=manager, contact_phone=phone,
                            status="PENDING"))
        self.singles = [User(user_type="SINGLE", full_name=n, mobile_number=f"+9191234{i:05d}")
                        for i, n in enumerate(SINGLES)]
        self.singles[-1].is_blocked = True
        self.db.add_all(self.singles)
        self.db.flush()

    def lines(self) -> list[tuple[str, int]]:
        picked = dict.fromkeys(self.rng.choices(self.names, self.weights, k=self.rng.choice([1, 2, 2, 3])))
        return [(name, self.rng.choice([1, 1, 1, 2])) for name in picked]

    def order(self, user: User, company: Company | None, lines, placed: datetime, status: str = "COMPLETED") -> None:
        items = [OrderItem(menu_item_id=self.menu[n].id, item_name_snapshot=n, category_snapshot=self.menu[n].category,
                           quantity=q, unit_price=self.menu[n].price, subtotal=self.menu[n].price * q)
                 for n, q in lines]
        total = sum(i.subtotal for i in items)
        order = Order(user_id=user.id, company_id=company.id if company else None, total_amount=total, items=items,
                      created_at=placed, order_status=status,
                      payment_mode="KHATA" if company else self.rng.choices(["UPI", "CASH"], [3, 2])[0],
                      payment_status="ON_TAB" if company else ("PAID" if status == "COMPLETED" else "PENDING"))
        if status != "PENDING":
            order.brewing_at = placed + timedelta(seconds=self.rng.randint(20, 90))
        if status in ("READY", "COMPLETED"):
            order.ready_at = order.brewing_at + timedelta(seconds=self.rng.randint(150, 330))
        if status == "COMPLETED":
            order.completed_at = order.ready_at + timedelta(seconds=self.rng.randint(30, 200))
        self.db.add(order)
        self.db.flush()
        if company:
            self.db.refresh(order, ["order_number"])
            company.current_balance += total
            self.db.add(KhataLedgerTransaction(company_id=company.id, order_id=order.id, entry_type="DEBIT",
                                               amount=total, balance_after=company.current_balance,
                                               note=f"Order #{order.order_number}", created_at=placed))

    def settle(self, company: Company, when: datetime) -> None:
        if company.current_balance <= 0:
            return
        amount, company.current_balance = company.current_balance, Decimal(0)
        self.db.add(KhataLedgerTransaction(company_id=company.id, entry_type="CREDIT", amount=amount,
                                           balance_after=0, note="UPI Settlement", created_at=when))
        self.db.query(Order).filter(Order.company_id == company.id, Order.payment_status == "ON_TAB").update(
            {"payment_status": "PAID"})

    def history(self) -> None:
        now = clock.now()
        cutoff = now - timedelta(minutes=30)
        company_weights = [c[6] for c in COMPANIES]
        customers = self.singles[:-1]
        for days_ago in range(HISTORY_DAYS, -1, -1):
            day = now.date() - timedelta(days=days_ago)
            if days_ago in (35, 21, 7):  # every company clears its tab every two weeks
                for company in self.companies:
                    self.settle(company, datetime.combine(day, time(9, 0), tzinfo=settings.tz))
            times = sorted(
                datetime.combine(day, time(hour, self.rng.randint(0, 59), self.rng.randint(0, 59)), tzinfo=settings.tz)
                for hour in self.rng.choices(HOURS, HOUR_WEIGHTS, k=self.rng.randint(20, 28)))
            for placed in times:
                if placed > cutoff:
                    continue
                if self.rng.random() < 0.6:
                    company = self.rng.choices(self.companies, company_weights)[0]
                    self.order(self.rng.choice(self.staff[company]), company, self.lines(), placed)
                else:
                    self.order(self.rng.choice(customers), None, self.lines(), placed)

    def live_orders(self) -> None:
        now = clock.now()
        tech, _, security = self.companies[:3]
        rahul, amit = self.staff[tech][0], self.staff[security][0]
        sneha, preeti, karan = self.singles[:3]
        live = [
            (karan, None, [("Special Masala Chai", 2)], 14, "READY"),
            (amit, security, [("Cold Coffee", 1), ("Indori Poha", 1)], 12, "READY"),
            (sneha, None, [("Special Veg Lunch Thali", 1), ("Hot Crispy Samosa", 2)], 7, "BREWING"),
            (rahul, tech, [("Special Masala Chai", 2), ("Without-Sugar Chai", 1), ("Filter Coffee", 1)], 3, "BREWING"),
            (preeti, None, [("Special Adrak Chai", 1), ("Vada Pav", 1)], 2, "PENDING"),
            (self.staff[tech][1], tech, [("Special Masala Chai", 3), ("Hot Crispy Samosa", 2)], 1, "PENDING"),
        ]
        for user, company, lines, minutes, status in live:
            self.order(user, company, lines, now - timedelta(minutes=minutes), status)


def seed_demo(db: Session) -> None:
    builder = Builder(db)
    builder.people()
    builder.history()
    builder.live_orders()

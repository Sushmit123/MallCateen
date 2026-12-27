"""PDF downloads. The built-in PDF fonts have no rupee glyph, so amounts are printed as "Rs."."""

from datetime import date
from decimal import Decimal

from fastapi import Response
from fpdf import FPDF

from app.models import Company, KhataLedgerTransaction
from app.services import clock

CATEGORY_LABELS = {
    "CHAI": "Total Chai (cups)",
    "COFFEE": "Total Coffee (cups)",
    "SNACKS": "Total Snacks (items)",
    "LUNCH": "Total Lunch (thalis)",
    "COLD_DRINKS": "Total Cold Drinks",
}


def money(value: Decimal | float) -> str:
    return f"Rs. {value:,.2f}"


def day(value: date) -> str:
    return value.strftime("%d %b %Y")


def _safe(text: object) -> str:
    """Built-in fonts are Latin-1 only; anything else (emoji, Hindi) becomes '?' instead of crashing."""
    return str(text).encode("latin-1", "replace").decode("latin-1")


class CanteenPdf(FPDF):
    def __init__(self, canteen: str, title: str):
        super().__init__()
        self.set_auto_page_break(True, margin=18)
        self.add_page()
        self.set_text_color(74, 44, 23)
        self.set_font("Helvetica", "B", 20)
        self.cell(0, 10, _safe(canteen.upper()), align="C", new_x="LMARGIN", new_y="NEXT")
        self.set_font("Helvetica", "B", 13)
        self.cell(0, 8, _safe(title), align="C", new_x="LMARGIN", new_y="NEXT")
        self.ln(2)

    def footer(self):
        self.set_y(-14)
        self.set_font("Helvetica", "", 8)
        self.cell(0, 6, f"Generated {clock.now():%d %b %Y, %I:%M %p}  |  Page {self.page_no()}", align="C")

    def text_line(self, text: str, bold: bool = False, align: str = "L"):
        self.set_font("Helvetica", "B" if bold else "", 11)
        self.multi_cell(0, 6.5, _safe(text), align=align, new_x="LMARGIN", new_y="NEXT")

    def grid(self, header: list[str], rows: list[list[object]], widths: tuple[int, ...], right: set[int]):
        self.set_font("Helvetica", "", 9.5)
        self.set_draw_color(222, 198, 170)
        aligns = tuple("RIGHT" if i in right else "LEFT" for i in range(len(header)))
        with self.table(col_widths=widths, text_align=aligns, line_height=6.5) as table:
            for values in [header, *rows]:
                row = table.row()
                for value in values:
                    row.cell(_safe(value))
        self.ln(3)

    def response(self, filename: str) -> Response:
        return Response(
            bytes(self.output()),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )


def receipt(
    canteen: str, company: Company, staff: int, from_date: date, to_date: date, lines: list[dict]
) -> Response:
    pdf = CanteenPdf(canteen, "Khata Receipt")
    where = f" ({company.wing_or_location})" if company.wing_or_location else ""
    pdf.text_line(f"Bill to: {company.company_name}{where}  |  Active staff: {staff}", align="C")
    pdf.text_line(f"Statement period: {day(from_date)} to {day(to_date)}", bold=True, align="C")
    pdf.ln(3)
    pdf.grid(
        ["Category", "Items", "Qty", "Amount"],
        [
            [CATEGORY_LABELS[line["category"]], ", ".join(line["item_names"]) or "-", line["quantity"],
             money(line["amount"])]
            for line in lines
            if line["quantity"]
        ],
        (42, 80, 18, 32),
        {2, 3},
    )
    pdf.text_line(f"TOTAL FOR THIS PERIOD: {money(sum(line['amount'] for line in lines))}", bold=True, align="R")
    pdf.text_line(f"Outstanding Khata balance today: {money(company.current_balance)}", align="R")
    return pdf.response("khata-receipt.pdf")


def ledger(canteen: str, sections: list[tuple[Company, list[KhataLedgerTransaction]]], days: int) -> Response:
    pdf = CanteenPdf(canteen, "Khata Book Ledger")
    pdf.text_line(f"Total outstanding: {money(sum(c.current_balance for c, _ in sections))}", bold=True, align="C")
    pdf.text_line(f"Showing the last {days} days of entries", align="C")
    for company, entries in sections:
        pdf.ln(3)
        pdf.text_line(f"{company.company_name}  -  balance {money(company.current_balance)}", bold=True)
        if not entries:
            pdf.text_line("No entries in this period.")
            continue
        pdf.grid(
            ["Date", "Note", "Charged", "Paid", "Balance"],
            [
                [
                    e.created_at.astimezone(clock.settings.tz).strftime("%d %b %Y, %I:%M %p"),
                    e.note or "-",
                    money(e.amount) if e.entry_type == "DEBIT" else "",
                    money(e.amount) if e.entry_type == "CREDIT" else "",
                    money(e.balance_after),
                ]
                for e in entries
            ],
            (42, 52, 28, 28, 30),
            {2, 3, 4},
        )
    return pdf.response("khata-ledger.pdf")


def analytics(canteen: str, data: dict) -> Response:
    pdf = CanteenPdf(canteen, "Chai Analytics Report")
    pdf.text_line(f"{day(data['from_date'])} to {day(data['to_date'])}", bold=True, align="C")
    pdf.text_line(f"Orders: {data['orders']}   |   Revenue: {money(data['revenue'])}", align="C")
    tables = [
        ("Most loved items", ["Item", "Sold", "Revenue"],
         [[i["name"], i["quantity"], money(i["revenue"])] for i in data["top_items"]]),
        ("Payment methods", ["Method", "Orders", "Amount"],
         [[p["mode"], p["orders"], money(p["amount"])] for p in data["payments"]]),
        ("Company consumption", ["Company", "Items", ""],
         [[c["company"], c["quantity"], ""] for c in data["companies"]]),
        ("Hourly demand (cups)", ["Hour", "Chai", "Coffee"],
         [[f"{h['hour']:02d}:00", h["chai"], h["coffee"]] for h in data["hourly"]]),
    ]
    for title, header, rows in tables:
        pdf.ln(3)
        pdf.text_line(title, bold=True)
        if rows:
            pdf.grid(header, rows, (90, 40, 50), {1, 2})
        else:
            pdf.text_line("No data for this period.")
    return pdf.response("chai-analytics.pdf")

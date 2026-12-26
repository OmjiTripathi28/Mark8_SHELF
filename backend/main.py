from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from contextlib import closing
import sqlite3

app = FastAPI(
    title="Mark8_SHELF API",
    description="Digital Shelf Intelligence and Product Analytics",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_methods=["GET"],
    allow_headers=["*"]
)

db_path = Path(__file__).resolve().parent.parent / "data" / "mark8_shelf.db"


def get_connection():
    conn = sqlite3.connect(db_path.as_uri() + "?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row
    return conn


@app.get("/")
def home():
    return {
        "project": "Mark8_SHELF",
        "status": "Running"
    }


STATES = [
    "In Stock",
    "Zero Inventory",
    "Discontinued",
    "Coming Soon",
    "Unknown"
]


@app.get("/products")
def get_products(
    page: int = Query(1, ge=1, le=1000000),
    limit: int = Query(10, ge=1, le=100),
    q: str = Query("", max_length=120),
    stock: str = "all"
):
    filters = []
    params = []

    term = q.strip().lower()

    if term:
        filters.append("""
            (
                instr(lower(name), ?)
                OR instr(lower(manufacturer), ?)
                OR instr(lower(CAST(id AS TEXT)), ?)
            )
        """)

        params.extend([term] * 3)

    if stock != "all":
        if stock not in STATES:
            raise HTTPException(
                status_code=422,
                detail="Invalid stock filter"
            )

        filters.append("stock_status = ?")
        params.append(stock)

    where = " WHERE " + " AND ".join(filters) if filters else ""

    issue = """
        (
            selling_price IS NULL
            OR selling_price <= 0
            OR regular_price IS NULL
            OR regular_price <= 0
            OR stock_status = 'Unknown'
        )
    """

    offset = (page - 1) * limit

    with closing(get_connection()) as conn:

        conn.execute("BEGIN")

        counts = dict.fromkeys(STATES, 0)
        issues = 0

        summary = conn.execute(f"""
            SELECT
                stock_status,
                COUNT(*) AS total,
                SUM({issue}) AS flagged
            FROM products
            {where}
            GROUP BY stock_status
        """, params).fetchall()

        for row in summary:
            counts[row["stock_status"]] = row["total"]
            issues += row["flagged"] or 0

        rows = conn.execute(f"""
            SELECT
                id,
                name,
                manufacturer,
                regular_price,
                selling_price,
                discount_percentage,
                stock_status,
                url,
                {issue} AS needs_review
            FROM products
            {where}
            ORDER BY id
            LIMIT ? OFFSET ?
        """, params + [limit, offset]).fetchall()

    return {
        "total": sum(counts.values()),
        "page": page,
        "limit": limit,
        "currency": "USD",
        "stock_counts": counts,
        "issues": issues,
        "products": [dict(row) for row in rows]
    }
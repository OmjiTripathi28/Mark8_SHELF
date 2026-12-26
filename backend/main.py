from fastapi import FastAPI, Query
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

@app.get("/products")
def get_products(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100)
):
    offset = (page - 1) * limit

    with closing(get_connection()) as conn:

        total = conn.execute(
            "SELECT COUNT(*) FROM products"
        ).fetchone()[0]

        rows = conn.execute("""
            SELECT id, name, manufacturer,
                   regular_price, selling_price,
                   discount_percentage, stock_status, url
            FROM products
            ORDER BY id
            LIMIT ? OFFSET ?
        """, (limit, offset)).fetchall()

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "currency": "USD",
        "products": [dict(row) for row in rows]
    }

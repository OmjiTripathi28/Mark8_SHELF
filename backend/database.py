import sqlite3
import pandas as pd
from pathlib import Path

root = Path(__file__).resolve().parent.parent

csv_path = root / "data" / "cleaned_products.csv"

db_path = root / "data" / "mark8_shelf.db"

df = pd.read_csv(
    csv_path,
    dtype={
        "id": str,
        "category": str,
        "stock": str
    },
    keep_default_na=False,
    na_values=[""]
)

if df.empty or df["id"].isna().any() or df["id"].duplicated().any():
    raise ValueError("Invalid product dataset")

conn = sqlite3.connect(db_path)

try:
    df.to_sql(
        "products",
        conn,
        if_exists="replace",
        index=False
    )

    cursor = conn.cursor()

    cursor.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS idx_product_id
        ON products(id)
    """)

    cursor.execute("SELECT COUNT(*) FROM products")

    print("Total Products:", cursor.fetchone()[0])

    cursor.execute("""
        SELECT name, selling_price, stock_status
        FROM products
        LIMIT 5
    """)

    for row in cursor.fetchall():
        print(row)

    conn.commit()

    print("Database created successfully!")

finally:
    conn.close()
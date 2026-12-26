import sqlite3
import pandas as pd
from pathlib import Path

db_path = Path(__file__).resolve().parent.parent / "data" / "mark8_shelf.db"

conn = sqlite3.connect(db_path)

def run_query(title, query):
    print(f"\n{title}")
    result = pd.read_sql_query(query, conn)
    print(result.to_string(index=False))

run_query("1. Total Products", """
    SELECT COUNT(*) AS total_products
    FROM products
""")

run_query("2. Inventory Overview", """
    SELECT stock_status, COUNT(*) AS total
    FROM products
    GROUP BY stock_status
    ORDER BY total DESC
""")

run_query("3. Most Expensive Available Products", """
    SELECT name, selling_price
    FROM products
    WHERE stock_status = 'In Stock'
    ORDER BY selling_price DESC
    LIMIT 10
""")

run_query("4. Price Analysis", """
    SELECT
        ROUND(AVG(selling_price), 2) AS average_price,
        MAX(selling_price) AS highest_price,
        MIN(selling_price) AS lowest_price
    FROM products
    WHERE selling_price > 0
""")

run_query("5. Top Manufacturers", """
    SELECT manufacturer,
           COUNT(*) AS total_products,
           ROUND(AVG(selling_price), 2) AS average_price
    FROM products
    WHERE manufacturer != 'Unknown'
    GROUP BY manufacturer
    HAVING COUNT(*) >= 10
    ORDER BY total_products DESC
    LIMIT 10
""")

run_query("6. Highest Discounts", """
    SELECT name, regular_price,
           selling_price, discount_percentage
    FROM products
    WHERE discount_percentage > 0
    ORDER BY discount_percentage DESC
    LIMIT 10
""")

run_query("7. Data Quality Issues", """
    SELECT id, name, selling_price, stock_status
    FROM products
    WHERE selling_price IS NULL
       OR selling_price <= 0
       OR stock_status = 'Unknown'
    LIMIT 10
""")

run_query("8. Products Above Average Price", """
    SELECT name, selling_price
    FROM products
    WHERE selling_price > (
        SELECT AVG(selling_price)
        FROM products
        WHERE selling_price > 0
    )
    ORDER BY selling_price DESC
    LIMIT 10
""")

conn.close()
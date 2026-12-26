import json
import hashlib
from pathlib import Path
from datetime import datetime
from bs4 import BeautifulSoup

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_DIR = BASE_DIR / "data"

PRODUCT_FILE = DATA_DIR / "boat_products.json"
HTML_FILE = DATA_DIR / "boat_collection.html"
HISTORY_FILE = DATA_DIR / "boat_dashboard.json"

products = json.loads(
    PRODUCT_FILE.read_text(encoding="utf-8")
)

html = HTML_FILE.read_bytes()

soup = BeautifulSoup(html, "lxml")

total_cards = len(soup.select("product-item"))

snapshot_id = hashlib.sha256(html).hexdigest()

snapshot_date = datetime.fromtimestamp(
    HTML_FILE.stat().st_mtime
).astimezone().isoformat(timespec="seconds")

if not products or not total_cards:
    raise ValueError("No product data available")

if len(products) > total_cards:
    raise ValueError("Product count exceeds source cards")

if any(p.get("last_updated") != snapshot_date for p in products):
    raise ValueError("Run boat_collection_scraper.py first")

if HISTORY_FILE.exists():
    dashboard = json.loads(
        HISTORY_FILE.read_text(encoding="utf-8")
    )
else:
    dashboard = {
        "products": [],
        "price_history": [],
        "scraping_history": [],
        "snapshots": []
    }

if snapshot_id in dashboard["snapshots"]:
    print("Snapshot already processed.")
    print("Duplicate history prevented.")
    raise SystemExit(0)

previous_products = {
    product["id"]: product
    for product in dashboard["products"]
}

successful = 0
price_changes = 0

for product in products:
    product_id = product["id"]

    price = product.get("price")

    previous = previous_products.get(product_id)

    previous_price = (
        previous.get("price") if previous else None
    )

    product["previous_price"] = previous_price

    if not product.get("name") or price is None or price <= 0:
        continue

    successful += 1

    if previous_price is not None and previous_price != price:
        price_changes += 1

    dashboard["price_history"].append({
        "product_id": product_id,
        "name": product["name"],
        "price": price,
        "date": snapshot_date
    })

failed = total_cards - successful

success_rate = round(
    successful / total_cards * 100, 2
)

dashboard["scraping_history"].append({
    "date": snapshot_date,
    "successful": successful,
    "failed": failed,
    "total": total_cards,
    "success_rate": success_rate,
    "source": "boAt saved collection"
})

dashboard["products"] = products

dashboard["snapshots"].append(snapshot_id)

temporary_file = HISTORY_FILE.with_suffix(".tmp")

temporary_file.write_text(
    json.dumps(dashboard, indent=4, ensure_ascii=False),
    encoding="utf-8"
)

temporary_file.replace(HISTORY_FILE)

print("\nHISTORY TRACKING REPORT")

print("Total Product Cards:", total_cards)
print("Successful Extractions:", successful)
print("Failed Extractions:", failed)
print("Extraction Success Rate:", success_rate, "%")
print("Price Changes:", price_changes)
print("Price History Records:", len(dashboard["price_history"]))
print("Total Snapshots:", len(dashboard["snapshots"]))

print("\nDashboard data saved successfully!")
from bs4 import BeautifulSoup
from pathlib import Path
import json
from datetime import datetime


file_path = Path(__file__).resolve().parent.parent / "data" / "boat.html"

html = file_path.read_text(encoding="utf-8")

soup = BeautifulSoup(html, "lxml")

selectors = {
    "name": "p.product-meta__title",
    "price": "span.price--highlight",
    "mrp": "span.price--compare",
    "discount": "p.custom-saved-price"
}

product = {}

for field, selector in selectors.items():
    element = soup.select_one(selector)

    if element:
        value = element.get_text(strip=True)
        value = value.replace("Regular price", "").replace("Sale price", "").strip()

        if field in ["price", "mrp"]:
            value = float(value.replace("₹", "").replace(",", ""))

        elif field == "discount":
            value = float(value.split("%")[0])

    else:
        value = None

    product[field] = value

product_info = soup.select_one("div.product__info[data-product-id]")

product["id"] = product_info.get("data-product-id") if product_info else None

product["brand"] = "boAt"

product["marketplace"] = "boAt Official"

product["url"] = "https://www.boat-lifestyle.com/products/rockerz-450"

product["last_updated"] = datetime.fromtimestamp(
    file_path.stat().st_mtime
).astimezone().isoformat(timespec="seconds")

print(json.dumps(product, indent=4))
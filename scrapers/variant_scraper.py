from bs4 import BeautifulSoup
from pathlib import Path
import json

file_path = Path(__file__).resolve().parent.parent / "data" / "boat.html"

html = file_path.read_text(encoding="utf-8")

soup = BeautifulSoup(html, "lxml")

container = soup.select_one("product-variants[data-product-variants-object]")

if not container:
    raise ValueError("Variant container not found")

raw_data = container.get("data-product-variants-object")

variants = json.loads(raw_data)

print("Total Variants:", len(variants))

variant_data = []

for variant in variants:

    quantity = variant.get("inventory_quantity")

    if quantity is None:
        stock = "unknown"
    elif quantity > 0:
        stock = "in-stock"
    else:
        stock = "out-of-stock"

    product = {
        "variant_id": variant.get("id"),
        "color": variant.get("title"),
        "price": variant.get("price"),
        "inventory": quantity,
        "stock": stock
    }

    variant_data.append(product)

print(json.dumps(variant_data, indent=4))

output_path = file_path.parent / "variants.json"

output_path.write_text(
    json.dumps(variant_data, indent=4),
    encoding="utf-8"
)

print("Variant data saved successfully!")
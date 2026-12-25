from bs4 import BeautifulSoup
from pathlib import Path

file_path = Path(__file__).resolve().parent.parent / "data" / "boat.html"

html = file_path.read_text(encoding="utf-8")

soup = BeautifulSoup(html, "lxml")

selectors = {
    "Product Name": "p.product-meta__title",
    "Selling Price": "span.price--highlight",
    "MRP": "span.price--compare",
    "Discount": "p.custom-saved-price"
}

for field, selector in selectors.items():
    element = soup.select_one(selector)

    if element:
        value = element.get_text(strip=True)
        value = value.replace("Regular price", "").replace("Sale price", "").strip()
    else:
        value = "Not Found"

    print(f"{field}: {value}")  
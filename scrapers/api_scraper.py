import requests
import json
from pathlib import Path

url = "https://www.adafruit.com/api/products"

headers = {
    "User-Agent": "Mark8Shelf-LearningProject/1.0"
}

file_path = Path(__file__).resolve().parent.parent / "data" / "raw_products.json"

response = requests.get(url, headers=headers, timeout=30)

response.raise_for_status()

data = response.json()

if not isinstance(data, list) or not data:
    raise ValueError("Invalid product data")

file_path.parent.mkdir(parents=True, exist_ok=True)

file_path.write_text(
    json.dumps(data, indent=4, ensure_ascii=False),
    encoding="utf-8"
)

print("Total Products:", len(data))
print("Data saved successfully!")
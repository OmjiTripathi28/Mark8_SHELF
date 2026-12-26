import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse
from pathlib import Path
import json

url = "https://www.boat-lifestyle.com/collections/bluetooth-wireless-headphones"

save_path = Path(__file__).resolve().parent.parent / "data" / "boat_urls.json"

try:
    response = requests.get(url, timeout=20)

    print("Status Code:", response.status_code)

    response.raise_for_status()

    soup = BeautifulSoup(response.content, "lxml")

    product_links = set()

    for link in soup.select('a[href*="/products/"]'):
        full_url = urljoin(response.url, link["href"])
        parsed = urlparse(full_url)

        if parsed.hostname != "www.boat-lifestyle.com":
            continue

        if "/products/" in parsed.path:
            handle = parsed.path.split("/products/")[-1].strip("/")

            if handle:
                product_links.add(
                    f"https://www.boat-lifestyle.com/products/{handle}"
                )

    product_links = sorted(product_links)

    print("Total Products Found:", len(product_links))

    for link in product_links[:10]:
        print(link)

    if product_links:
        save_path.write_text(
            json.dumps(product_links, indent=4),
            encoding="utf-8"
        )

        print("Product URLs saved successfully!")

except requests.RequestException as error:
    print("Request failed:", error)
import requests
import json
import re
import time
import logging
from bs4 import BeautifulSoup
from pathlib import Path
from datetime import datetime
from urllib.parse import urljoin

BASE_DIR = Path(__file__).resolve().parent.parent

URL_FILE = BASE_DIR / "data" / "boat_urls.json"
OUTPUT_FILE = BASE_DIR / "data" / "boat_products.json"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)

urls = json.loads(URL_FILE.read_text(encoding="utf-8"))

session = requests.Session()

products = []


def get_text(soup, selector):
    element = soup.select_one(selector)
    return element.get_text(strip=True) if element else None


def clean_number(value):
    if not value:
        return None

    match = re.search(r"\d+(?:\.\d+)?", value.replace(",", ""))

    return float(match.group()) if match else None


def scrape_product(url):
    response = session.get(url, timeout=20)

    response.raise_for_status()

    soup = BeautifulSoup(response.content, "lxml")

    name = get_text(soup, "p.product-meta__title")

    price = clean_number(
        get_text(soup, "span.price--highlight")
    )

    mrp = clean_number(
        get_text(soup, "span.price--compare")
    )

    rating_element = soup.select_one(".rating__stars")

    rating = (
        clean_number(rating_element.get("data-rating"))
        if rating_element else None
    )

    reviews = clean_number(
        get_text(soup, ".rating__caption")
    )

    image_element = soup.select_one('meta[property="og:image"]')

    image = (
        urljoin(url, image_element["content"]).replace("http://", "https://", 1)
        if image_element and image_element.get("content")
        else None
    )

    product_element = soup.select_one("[data-product-id]")

    product_id = (
        product_element.get("data-product-id")
        if product_element else None
    )

    discount = (
        round((mrp - price) / mrp * 100, 2)
        if mrp and price is not None else None
    )

    variant_element = soup.select_one(
        "product-variants[data-product-variants-object]"
    )

    stock = "unknown"
    variants = []

    if variant_element:
        variants = json.loads(
            variant_element["data-product-variants-object"]
        )

        quantities = [
            variant.get("inventory_quantity")
            for variant in variants
        ]

        if any(isinstance(q, int) and q > 0 for q in quantities):
            stock = "in-stock"

        elif quantities and all(q == 0 for q in quantities):
            stock = "out-of-stock"

    if not name:
        raise ValueError("Product name missing")

    return {
        "id": product_id,
        "name": name,
        "brand": "boAt",
        "marketplace": "boAt Official",
        "price": price,
        "mrp": mrp,
        "discount": discount,
        "rating": rating,
        "reviews": int(reviews) if reviews is not None else None,
        "stock": stock,
        "variant_count": len(variants),
        "image": image,
        "url": url,
        "currency": "INR",
        "last_updated": datetime.now().astimezone().isoformat(
            timespec="seconds"
        )
    }


for index, url in enumerate(urls[:3], start=1):

    logging.info("Scraping product %s | %s", index, url)

    try:
        product = scrape_product(url)

        products.append(product)

        print(json.dumps(product, indent=4, ensure_ascii=False))

        logging.info("Successfully extracted %s", product["name"])

    except requests.HTTPError as error:
        logging.error("%s", error)

        if error.response.status_code in (403, 429):
            logging.warning("Access restricted. Stopping scraper.")
            break

    except (requests.RequestException, ValueError) as error:
        logging.error("Failed: %s", error)

    time.sleep(5)


if products:
    OUTPUT_FILE.write_text(
        json.dumps(products, indent=4, ensure_ascii=False),
        encoding="utf-8"
    )

logging.info("Total products extracted: %s", len(products))

session.close()

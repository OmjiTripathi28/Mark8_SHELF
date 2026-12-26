from bs4 import BeautifulSoup
from pathlib import Path
from urllib.parse import urljoin
from datetime import datetime
import json
import re


BASE_DIR = Path(__file__).resolve().parent.parent

INPUT_FILE = BASE_DIR / "data" / "boat_collection.html"
OUTPUT_FILE = BASE_DIR / "data" / "boat_products.json"

html = INPUT_FILE.read_text(encoding="utf-8")

soup = BeautifulSoup(html, "lxml")

cards = soup.select("product-item")

print("Total Product Cards:", len(cards))

products = []
seen = set()


def extract_number(element):
    if not element:
        return None

    text = element.get_text(strip=True).replace(",", "")

    match = re.search(r"\d+(?:\.\d+)?", text)

    return float(match.group()) if match else None


def extract_image(card):
    images = card.select("img")

    for image in images:
        src = (
            image.get("data-src")
            or image.get("data-original")
            or image.get("src")
        )

        if not src:
            continue

        alt = image.get("alt", "").lower()

        excluded = [
            "offer",
            "star",
            "verified",
            "icon",
            "logo",
            "badge"
        ]

        if any(word in alt for word in excluded):
            continue

        if src.startswith("data:"):
            continue

        if "products/" in src or "files/" in src:
            return urljoin(
                "https://www.boat-lifestyle.com",
                src
            ).replace("http://", "https://", 1)

    return None


def extract_stock(card):
    buttons = card.select("button")

    for button in buttons:
        text = button.get_text(" ", strip=True).lower()

        if any(word in text for word in [
            "sold out",
            "notify me",
            "out of stock",
            "restocking soon"
        ]):
            return "out-of-stock"

        if "add to cart" in text:
            if not button.has_attr("disabled"):
                return "in-stock"

    return "unknown"


def extract_rating(card):
    stars = card.select_one(".rating__stars")

    if stars and stars.get("data-rating"):
        try:
            return float(stars["data-rating"])
        except ValueError:
            return None

    return None


def extract_reviews(card):
    review_element = card.select_one(".rating__caption")

    count = extract_number(review_element)

    if count is not None:
        return int(count)

    text = card.get_text(" ", strip=True).lower()

    if "be first to review" in text:
        return 0

    return None


last_updated = datetime.fromtimestamp(
    INPUT_FILE.stat().st_mtime
).astimezone().isoformat(timespec="seconds")


for card in cards:

    title = card.select_one("a.product-item-meta__title")

    if not title or not title.get("href"):
        continue

    name = title.get_text(strip=True)

    url = urljoin(
        "https://www.boat-lifestyle.com",
        title["href"]
    ).split("?")[0]

    if url in seen:
        continue

    seen.add(url)

    price = extract_number(
        card.select_one("span.price--highlight")
    )

    mrp = extract_number(
        card.select_one("span.price--compare")
    )

    discount = extract_number(
        card.select_one("p.off")
    )

    if discount is None and mrp and price is not None:
        discount = round((mrp - price) / mrp * 100, 2)

    rating = extract_rating(card)

    reviews = extract_reviews(card)

    image = extract_image(card)

    stock = extract_stock(card)

    product = {
        "id": url.rstrip("/").split("/")[-1],
        "name": name,
        "brand": "boAt",
        "marketplace": "boAt Official",
        "price": price,
        "mrp": mrp,
        "discount": discount,
        "rating": rating,
        "reviews": reviews,
        "stock": stock,
        "image": image,
        "currency": "INR",
        "url": url,
        "last_updated": last_updated
    }

    products.append(product)


print("\nUnique Products:", len(products))

print("\nFIRST 3 PRODUCTS:")

print(json.dumps(
    products[:3],
    indent=4,
    ensure_ascii=False
))


if products:
    OUTPUT_FILE.write_text(
        json.dumps(
            products,
            indent=4,
            ensure_ascii=False
        ),
        encoding="utf-8"
    )

    print("\nProducts saved successfully!")


print("\nDATA QUALITY SUMMARY")

print("Total Products:", len(products))

print(
    "Missing Prices:",
    sum(p["price"] is None for p in products)
)

print(
    "Missing Images:",
    sum(p["image"] is None for p in products)
)

print(
    "Missing Ratings:",
    sum(p["rating"] is None for p in products)
)

print(
    "In Stock:",
    sum(p["stock"] == "in-stock" for p in products)
)

print(
    "Out of Stock:",
    sum(p["stock"] == "out-of-stock" for p in products)
)

print(
    "Unknown Stock:",
    sum(p["stock"] == "unknown" for p in products)
)


if cards:
    print("\nALL IMAGES:")

    for image in cards[0].select("img"):
        print(str(image)[:500])
        print()

    print("\nALL BUTTONS:")

    for button in cards[0].select("button"):
        print(str(button)[:600])
        print()

    print("\nSTOCK RELATED TEXT:")

    print(cards[0].get_text(" ", strip=True))
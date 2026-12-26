import requests
import logging
from pathlib import Path
from bs4 import BeautifulSoup

BASE_DIR = Path(__file__).resolve().parent.parent

OUTPUT_FILE = BASE_DIR / "data" / "boat_collection.html"

URL = "https://www.boat-lifestyle.com/collections/bluetooth-wireless-headphones"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)


def download_collection():
    logging.info("Requesting collection page")

    response = requests.get(URL, timeout=30)

    logging.info("Status Code: %s", response.status_code)

    if response.status_code == 429:
        logging.warning(
            "Rate limited. Retry-After: %s",
            response.headers.get("Retry-After", "Not specified")
        )
        return False

    response.raise_for_status()

    soup = BeautifulSoup(response.content, "lxml")

    cards = soup.select("product-item")

    logging.info("Product cards found: %s", len(cards))

    valid_cards = [
        card for card in cards
        if card.select_one("a.product-item-meta__title")
        and card.select_one("span.price--highlight")
    ]

    logging.info("Cards with name and price elements: %s", len(valid_cards))

    if not cards or len(valid_cards) != len(cards):
        logging.warning("Collection validation failed")
        logging.warning("Existing HTML preserved")
        return False

    new_file = OUTPUT_FILE.with_name("boat_collection_new.html")

    new_file.write_bytes(response.content)

    logging.info("New collection saved successfully")
    logging.info("Existing collection preserved for comparison")

    return True


if __name__ == "__main__":
    try:
        if not download_collection():
            raise SystemExit(1)

    except requests.RequestException as error:
        logging.error("Download failed: %s", error)
        raise SystemExit(1)
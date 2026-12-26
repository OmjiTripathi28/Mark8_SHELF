import unittest
import json
from pathlib import Path
from urllib.parse import urlparse


BASE_DIR = Path(__file__).resolve().parent.parent

DATA_FILE = BASE_DIR / "data" / "boat_dashboard.json"


class TestProductData(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(
            DATA_FILE.read_text(encoding="utf-8")
        )

        cls.products = cls.data["products"]

    def test_products_exist(self):
        self.assertGreater(len(self.products), 0)

    def test_unique_product_ids(self):
        ids = [p["id"] for p in self.products]

        self.assertEqual(len(ids), len(set(ids)))

    def test_product_names(self):
        for product in self.products:
            self.assertTrue(product["name"].strip())

    def test_valid_prices(self):
        for product in self.products:
            self.assertIsNotNone(product["price"])
            self.assertGreater(product["price"], 0)

    def test_valid_mrp(self):
        for product in self.products:
            self.assertIsNotNone(product["mrp"])

            self.assertGreaterEqual(
                product["mrp"],
                product["price"]
            )

    def test_discount_range(self):
        for product in self.products:
            discount = product["discount"]

            self.assertIsNotNone(discount)
            self.assertGreaterEqual(discount, 0)
            self.assertLessEqual(discount, 100)

    def test_rating_range(self):
        for product in self.products:
            rating = product["rating"]

            if rating is not None:
                self.assertGreaterEqual(rating, 0)
                self.assertLessEqual(rating, 5)

    def test_stock_status(self):
        allowed = {"in-stock", "out-of-stock", "unknown"}

        for product in self.products:
            self.assertIn(product["stock"], allowed)

    def test_product_urls(self):
        for product in self.products:
            url = urlparse(product["url"])

            self.assertEqual(url.scheme, "https")
            self.assertEqual(url.hostname, "www.boat-lifestyle.com")

    def test_product_images(self):
        for product in self.products:
            self.assertTrue(product["image"])

            url = urlparse(product["image"])

            self.assertEqual(url.scheme, "https")
            self.assertTrue(url.hostname)

    def test_price_history(self):
        history = self.data["price_history"]

        self.assertGreater(len(history), 0)

        for record in history:
            self.assertGreater(record["price"], 0)

    def test_scraping_history(self):
        history = self.data["scraping_history"]

        self.assertGreater(len(history), 0)

        for run in history:
            self.assertEqual(
                run["successful"] + run["failed"],
                run["total"]
            )

    def test_unique_snapshots(self):
        snapshots = self.data["snapshots"]

        self.assertEqual(
            len(snapshots),
            len(set(snapshots))
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
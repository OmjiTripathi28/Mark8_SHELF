import subprocess
import sys
import logging
import time
import shutil
import json
import tempfile
from pathlib import Path
from datetime import datetime

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_DIR = BASE_DIR / "data"

LOG_DIR = BASE_DIR / "logs"

LOG_DIR.mkdir(exist_ok=True)

LOG_FILE = LOG_DIR / "pipeline.log"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    handlers=[
        logging.FileHandler(LOG_FILE, encoding="utf-8"),
        logging.StreamHandler()
    ]
)


def run_step(name, script):
    logging.info("Starting: %s", name)

    start = time.perf_counter()

    result = subprocess.run(
        [sys.executable, "-X", "utf8", str(script)],
        cwd=BASE_DIR,
        capture_output=True,
        encoding="utf-8",
        timeout=120
    )

    duration = time.perf_counter() - start

    if result.returncode != 0:
        logging.error("%s", result.stderr)
        raise RuntimeError(f"{name} failed")

    if result.stderr:
        logging.info("%s", result.stderr.strip())

    if result.stdout:
        logging.info("%s", result.stdout.strip()[-500:])

    logging.info(
        "Completed: %s | %.2f seconds",
        name,
        duration
    )


def run_pipeline():
    start = time.perf_counter()

    logging.info("=" * 50)
    logging.info("MARK8 SHELF AUTOMATED PIPELINE")
    logging.info("Started: %s", datetime.now())

    try:
        new_html = DATA_DIR / "boat_collection_new.html"

        if not new_html.exists():
            run_step(
                "Live Collection Download",
                BASE_DIR / "scrapers" / "collection_downloader.py"
            )

        if not new_html.exists():
            raise FileNotFoundError("New collection unavailable")

        with tempfile.TemporaryDirectory(dir=DATA_DIR) as temp:

            stage = Path(temp)

            for folder in ["data", "backend", "scrapers"]:
                (stage / folder).mkdir()

            shutil.copy2(
                new_html,
                stage / "data" / "boat_collection.html"
            )

            for script in [
                "scrapers/boat_collection_scraper.py",
                "backend/history_tracker.py"
            ]:
                shutil.copy2(BASE_DIR / script, stage / script)

            history = DATA_DIR / "boat_dashboard.json"

            if history.exists():
                shutil.copy2(
                    history,
                    stage / "data" / "boat_dashboard.json"
                )

            run_step(
                "Product Extraction",
                stage / "scrapers" / "boat_collection_scraper.py"
            )

            product_file = stage / "data" / "boat_products.json"

            products = json.loads(
                product_file.read_text(encoding="utf-8")
            )

            if not products:
                raise ValueError("No products extracted")

            if any(
                not p.get("name")
                or p.get("price") is None
                or p["price"] <= 0
                for p in products
            ):
                raise ValueError("Invalid product data detected")

            logging.info("Validated products: %s", len(products))

            run_step(
                "Price History and Monitoring",
                stage / "backend" / "history_tracker.py"
            )

            dashboard_file = stage / "data" / "boat_dashboard.json"

            dashboard = json.loads(
                dashboard_file.read_text(encoding="utf-8")
            )

            for filename in [
                "boat_collection.html",
                "boat_products.json",
                "boat_dashboard.json"
            ]:
                source = stage / "data" / filename
                source.replace(DATA_DIR / filename)

            new_html.unlink()

            logging.info(
                "Total snapshots: %s",
                len(dashboard["snapshots"])
            )

            logging.info(
                "Price history records: %s",
                len(dashboard["price_history"])
            )

        logging.info("PIPELINE COMPLETED SUCCESSFULLY")

    except Exception:
        logging.exception("PIPELINE FAILED")
        raise

    finally:
        logging.info(
            "Total execution time: %.2f seconds",
            time.perf_counter() - start
        )

        logging.info("=" * 50)


if __name__ == "__main__":
    run_pipeline()
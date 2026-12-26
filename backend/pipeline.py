import subprocess
import sys
import logging
import time
from pathlib import Path
from datetime import datetime

BASE_DIR = Path(__file__).resolve().parent.parent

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

STEPS = [
    (
        "Product Extraction",
        "scrapers/boat_collection_scraper.py"
    ),
    (
        "Price History and Monitoring",
        "backend/history_tracker.py"
    )
]


def run_step(name, script):
    logging.info("Starting: %s", name)

    start = time.perf_counter()

    result = subprocess.run(
        [sys.executable, "-X", "utf8", str(BASE_DIR / script)],
        cwd=BASE_DIR,
        capture_output=True,
        encoding="utf-8",
        timeout=120
    )

    duration = time.perf_counter() - start

    if result.returncode != 0:
        logging.error("%s", result.stderr)
        raise RuntimeError(f"{name} failed")

    logging.info("%s", result.stdout.strip())

    logging.info(
        "Completed: %s | Duration: %.2f seconds",
        name,
        duration
    )


def run_pipeline():
    start = time.perf_counter()

    logging.info("=" * 50)
    logging.info("MARK8 SHELF PIPELINE STARTED")
    logging.info("Run time: %s", datetime.now())

    try:
        for name, script in STEPS:
            run_step(name, script)

        logging.info("PIPELINE COMPLETED SUCCESSFULLY")

    except Exception:
        logging.exception("PIPELINE FAILED")
        raise

    finally:
        duration = time.perf_counter() - start

        logging.info(
            "Total execution time: %.2f seconds",
            duration
        )

        logging.info("=" * 50)


if __name__ == "__main__":
    run_pipeline()
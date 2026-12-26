from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.common.exceptions import ElementClickInterceptedException
from pathlib import Path
import logging
import json


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)

BASE_DIR = Path(__file__).resolve().parent.parent

OUTPUT_FILE = BASE_DIR / "data" / "selenium_products.json"

URL = "http://127.0.0.1:5500/frontend/index.html"

options = Options()

options.add_argument("--headless=new")
options.add_argument("--window-size=1920,1080")

driver = webdriver.Chrome(options=options)

wait = WebDriverWait(driver, 15)

products = []
seen = set()
page = 1


try:
    driver.get(URL)

    while True:
        logging.info("Processing page %s", page)

        wait.until(
            EC.presence_of_element_located(
                (By.CSS_SELECTOR, "#product-table-body .product-name")
            )
        )

        rows = driver.find_elements(
            By.CSS_SELECTOR,
            "#product-table-body tr"
        )

        logging.info("Products found: %s", len(rows))

        for row in rows:
            columns = row.find_elements(By.TAG_NAME, "td")

            if len(columns) < 11:
                continue

            product_id = row.find_element(
                By.CLASS_NAME, "product-id"
            ).text

            if product_id in seen:
                raise ValueError(f"Duplicate product: {product_id}")

            seen.add(product_id)

            product = {
                "id": product_id,
                "name": row.find_element(
                    By.CLASS_NAME, "product-name"
                ).text,
                "brand": columns[1].text,
                "marketplace": columns[2].text,
                "mrp": columns[3].text,
                "price": columns[4].text,
                "discount": columns[5].text,
                "rating": columns[6].text,
                "stock": columns[7].text,
                "quality": columns[8].text
            }

            products.append(product)

        next_button = driver.find_element(By.ID, "next-page")

        if not next_button.is_enabled():
            logging.info("Last page reached")
            break

        old_row = rows[0]

        driver.execute_script(
            "arguments[0].scrollIntoView({behavior: 'instant', block: 'center'});",
            next_button
        )

        wait.until(
            EC.element_to_be_clickable((By.ID, "next-page"))
        )

        try:
            next_button.click()

        except ElementClickInterceptedException:
            logging.warning("Using JavaScript click fallback")

            driver.execute_script(
                "arguments[0].click();",
                next_button
            )

        wait.until(EC.staleness_of(old_row))

        page += 1

        wait.until(
            lambda d: d.find_element(
                By.ID, "current-page"
            ).text.strip() == str(page)
        )

        logging.info("Successfully navigated to page %s", page)

    OUTPUT_FILE.write_text(
        json.dumps(products, indent=4, ensure_ascii=False),
        encoding="utf-8"
    )

    logging.info("Total pages processed: %s", page)
    logging.info("Unique products extracted: %s", len(products))

    print(json.dumps(products[:2], indent=4, ensure_ascii=False))

except Exception:
    logging.exception("Pagination failed")
    raise

finally:
    driver.quit()
    logging.info("Browser closed")
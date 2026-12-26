from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException

options = webdriver.ChromeOptions()

options.add_argument("--headless=new")
options.add_argument("--window-size=1920,1080")

driver = webdriver.Chrome(options=options)

try:
    driver.get("http://127.0.0.1:5500/frontend/index.html")

    wait = WebDriverWait(driver, 10)

    wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, ".product-name")
        )
    )

    rows = driver.find_elements(
        By.XPATH,
        "//tbody[@id='product-table-body']/tr"
    )

    print("Total visible products:", len(rows))

    for row in rows:

        name = row.find_element(
            By.CSS_SELECTOR, ".product-name"
        ).text

        brand = row.find_element(
            By.XPATH, "./td[2]"
        ).text

        marketplace = row.find_element(
            By.XPATH, "./td[3]"
        ).text

        price = row.find_element(
            By.XPATH, "./td[5]"
        ).text

        stock = row.find_element(
            By.XPATH, "./td[8]"
        ).text

        print(name, brand, marketplace, price, stock)

except TimeoutException:
    print("Product loading timed out")

finally:
    driver.quit()
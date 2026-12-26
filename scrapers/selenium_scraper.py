from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

driver = webdriver.Chrome()

try:
    driver.get("http://127.0.0.1:5500/frontend/")

    wait = WebDriverWait(driver, 10)

    product = wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, ".product-name")
        )
    )

    print("Page Title:", driver.title)
    print("Product Name:", product.text)

    input("Press Enter to close browser...")

finally:
    driver.quit()
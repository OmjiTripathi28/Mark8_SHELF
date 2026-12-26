# Mark8_SHELF
Automated product intelligence, price monitoring and data quality platform powered by web scraping and analytics.
<div align="center">

# Mark8 SHELF

### Digital Shelf Intelligence & Automated Product Monitoring

An end-to-end data engineering project that automates product extraction, price tracking, inventory monitoring and data quality analysis.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Dashboard-6366F1?style=for-the-badge&logo=githubpages&logoColor=white)](https://omjitripathi28.github.io/Mark8_SHELF/)
[![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Selenium](https://img.shields.io/badge/Selenium-Automation-43B02A?style=for-the-badge&logo=selenium&logoColor=white)](https://www.selenium.dev/)

[![Deployment](https://github.com/OmjiTripathi28/Mark8_SHELF/actions/workflows/deploy.yml/badge.svg)](https://github.com/OmjiTripathi28/Mark8_SHELF/actions)

[Live Dashboard](https://omjitripathi28.github.io/Mark8_SHELF/) · [Features](#features) · [Architecture](#system-architecture) · [Installation](#installation) · [Testing](#testing)

</div>

---

![Dashboard Preview](screenshots/dashboard.png)

## Overview

E-commerce teams manage thousands of product listings across digital marketplaces. Monitoring prices, availability, discounts and inconsistent product information manually becomes increasingly difficult as catalogues grow.

Mark8 SHELF explores how automated data collection and analytics can help teams identify pricing changes, inventory gaps and product data quality issues.

This project demonstrates the complete journey from raw web data to an interactive analytics dashboard.

## Project Highlights

| Metric | Recorded Result |
|---|---:|
| API product records processed | 5,614 |
| boAt products monitored | 18 |
| Historical collection snapshots | 3 |
| Historical price observations | 54 |
| Automated data validation tests | 13 |
| Selenium pagination test | 2 pages |
| Scheduled pipeline frequency | Daily |
| Latest recorded pipeline duration | 10.56 seconds |

These metrics represent recorded development runs and may change with subsequent data collection.

## Features

### Automated Web Scraping

- HTML extraction using Requests and BeautifulSoup
- CSS selectors and XPath
- Product URL discovery and deduplication
- Embedded JSON extraction
- Product variant analysis
- HTTP error and rate-limit handling
- Selenium-based browser automation
- Explicit waits and dynamic pagination

### Price Intelligence

- Selling price and MRP extraction
- Discount calculation
- Historical price tracking
- Previous price comparison
- Daily average price visualization
- Separate INR and USD source views

### Inventory Monitoring

- Availability classification
- Variant-level inventory extraction
- Zero inventory identification
- Discontinued product classification
- Unknown stock detection

### Data Quality Monitoring

- Missing product information detection
- Invalid price identification
- Duplicate product detection
- Stock classification validation
- Product-level issue reporting
- Automated regression checks

### Dashboard

- Interactive KPI cards
- Product search and filtering
- Paginated product catalogue
- CSV export
- Interactive charts
- Dark and light themes
- Extraction history
- Data quality drill-down

### Automation

- Multi-stage Python pipeline
- Scheduled execution using Windows Task Scheduler
- Execution logging
- Processing time measurement
- Duplicate snapshot prevention
- Staged data validation
- Automated testing and deployment using GitHub Actions

## Dashboard Preview

### Product Intelligence

![Product Intelligence](screenshots/products.png)

### Dark Mode

![Dark Mode](screenshots/dark-mode.png)

### Extraction History

![Run History](screenshots/run-history.png)

## System Architecture

```mermaid
flowchart TD
    A[boAt Collection Page] --> B[Requests and BeautifulSoup]
    C[Adafruit Products API] --> D[JSON Extraction]

    B --> E[Product Validation]
    D --> F[Pandas and NumPy]

    E --> G[Snapshot Deduplication]
    G --> H[Price History]
    H --> I[Dashboard JSON]

    F --> J[SQLite Database]
    J --> K[FastAPI]

    I --> L[Interactive Dashboard]
    K --> L

    L --> M[Chart.js Analytics]
    L --> N[CSV Export]
    L --> O[Selenium UI Validation]

    P[Windows Task Scheduler] --> B

    Q[GitHub Actions] --> R[Automated Tests]
    R --> S[GitHub Pages Deployment]
    I --> S
```

## Technology Stack

| Category | Technologies |
|---|---|
| Programming | Python, JavaScript |
| Web Scraping | Requests, BeautifulSoup, lxml |
| Browser Automation | Selenium, Chrome WebDriver |
| Data Processing | Pandas, NumPy |
| Database | SQLite, SQL |
| Backend | FastAPI, Uvicorn |
| Frontend | HTML5, CSS3, JavaScript |
| Visualization | Chart.js |
| Icons | Lucide |
| Testing | unittest |
| Scheduling | Windows Task Scheduler |
| CI/CD | GitHub Actions |
| Deployment | GitHub Pages |
| Version Control | Git, GitHub |

## Data Sources

### boAt

Collection-level product extraction from the official boAt website.

Extracted attributes include product name, selling price, MRP, discount, rating, review count, availability indicators, image URL and product URL.

### Adafruit

Structured product data collected through the Adafruit Products API for local data engineering and SQL analytics experiments.

The processing pipeline handled 5,614 product records during development.

## Data Engineering Pipeline

### 1. Extraction

Collect product information from HTML documents and structured API responses.

### 2. Transformation

- Normalize numerical values
- Remove currency formatting
- Convert data types
- Handle missing values
- Calculate discounts
- Classify inventory
- Identify duplicate records

### 3. Validation

Validate product identifiers, prices, ratings, URLs and inventory classifications before downstream processing.

### 4. Storage

Store processed data using JSON, CSV and SQLite according to the requirements of each pipeline.

### 5. Analytics

Generate inventory summaries, price statistics, manufacturer-level aggregations and data quality reports.

### 6. Visualization

Present processed data through an interactive web dashboard.

## Sample Analytics

### Adafruit Inventory Analysis

| Inventory Status | Products |
|---|---:|
| In Stock | 2,847 |
| Discontinued | 2,084 |
| Zero Inventory | 516 |
| Unknown | 161 |
| Coming Soon | 6 |
| **Total** | **5,614** |

### boAt Collection Analysis

| Metric | Products |
|---|---:|
| Total Products | 18 |
| In Stock Indicators | 17 |
| Unknown Availability | 1 |
| Missing Prices | 0 |
| Missing Image URLs | 0 |
| Products Without Ratings | 7 |

Availability is inferred from product page indicators and does not represent independently verified warehouse inventory.

## Project Structure

```text
Mark8_SHELF/
├── .github/
│   └── workflows/
│       └── deploy.yml
├── backend/
│   ├── analytics.py
│   ├── data_processor.py
│   ├── database.py
│   ├── history_tracker.py
│   ├── main.py
│   ├── pipeline.py
│   └── schedule_pipeline.ps1
├── data/
│   ├── boat_dashboard.json
│   ├── boat_products.json
│   ├── boat_urls.json
│   └── selenium_products.json
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── scrapers/
│   ├── advanced_selenium.py
│   ├── api_scraper.py
│   ├── boat_collection_scraper.py
│   ├── boat_product_scraper.py
│   ├── boat_scraper.py
│   ├── collection_downloader.py
│   ├── pagination_scraper.py
│   ├── selenium_scraper.py
│   ├── static_scraper.py
│   └── variant_scraper.py
├── screenshots/
├── tests/
│   └── test_products.py
├── .gitignore
├── requirements.txt
└── README.md
```

## Installation

### Clone the repository

```bash
git clone https://github.com/OmjiTripathi28/Mark8_SHELF.git
cd Mark8_SHELF
```

### Create a virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### Install dependencies

```bash
python -m pip install -r requirements.txt
```

### Launch the dashboard

Run the following command from the project root.

```bash
python -m http.server 5500 --bind 127.0.0.1
```

Open the dashboard at [localhost](http://127.0.0.1:5500/frontend/index.html).

The committed boAt snapshot supports local dashboard exploration without running the collection pipeline.

## Running the Data Pipeline

```bash
python backend/pipeline.py
```

The pipeline downloads or processes a pending collection snapshot, extracts product information, validates records and updates historical observations.

### Running the local API pipeline

```bash
python scrapers/api_scraper.py
python backend/data_processor.py
python backend/database.py
python backend/analytics.py
```

### Start FastAPI

```bash
python -m uvicorn backend.main:app --reload
```

Interactive API documentation is available at [Swagger UI](http://127.0.0.1:8000/docs).

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Service status |
| GET | `/products` | Retrieve products |
| GET | `/products?page=2&limit=10` | Pagination |
| GET | `/products?q=raspberry` | Product search |
| GET | `/products?stock=In%20Stock` | Inventory filtering |
| GET | `/docs` | Interactive API documentation |

## Selenium Automation

```bash
python scrapers/pagination_scraper.py
```

The Selenium automation script validates dynamically rendered product rows and pagination on the local dashboard.

It uses headless Chrome, explicit waits, duplicate detection and browser cleanup.

The local dashboard server must be running before execution.

## Testing

```bash
python -m unittest discover -s tests -v
```

The automated test suite includes 13 data validation checks.

| Test Category | Status |
|---|---|
| Product existence | Passed |
| Unique product IDs | Passed |
| Product names | Passed |
| Selling prices | Passed |
| MRP validation | Passed |
| Discount range | Passed |
| Rating range | Passed |
| Stock classification | Passed |
| Product URLs | Passed |
| Image URL format | Passed |
| Price history | Passed |
| Extraction history | Passed |
| Snapshot uniqueness | Passed |

## Scheduling and Monitoring

Register the daily pipeline on Windows.

```powershell
.\backend\schedule_pipeline.ps1
```

Check scheduled task status.

```powershell
Get-ScheduledTaskInfo -TaskName "Mark8_SHELF_Daily_Pipeline"
```

Read execution logs.

```powershell
Get-Content .\logs\pipeline.log -Tail 30 -Encoding UTF8
```

## Engineering Challenges

| Challenge | Implementation |
|---|---|
| HTTP 429 rate limiting | Stop restricted requests and preserve existing data |
| Dynamic content | Selenium explicit waits |
| Click interception | Scrolling and JavaScript fallback |
| Duplicate products | Product identifier validation |
| Duplicate snapshots | SHA-256 content fingerprinting |
| Inconsistent stock formats | Rule-based inventory classification |
| Missing ratings | Nullable rating fields |
| Invalid monetary values | Numeric conversion and validation |
| Failed processing stages | Staged processing and execution logging |
| Large product datasets | SQL-based server-side pagination |

## Continuous Integration and Deployment

GitHub Actions runs the automated data validation suite on pushes to the main branch.

Successful workflows publish the frontend and committed boAt dashboard snapshot to GitHub Pages.

## Current Limitations

- The public demo displays a committed product snapshot.
- FastAPI and SQLite operate locally.
- Scheduled collection runs on the configured Windows machine.
- Local data updates require publication to update the public demo.
- Stock availability is inferred from listing indicators.
- Extraction success measures valid product records within processed snapshots.
- Historical price analysis depends on the available collection dates.

## Future Improvements

- Cloud-hosted backend and database
- Automated price change notifications
- Cross-marketplace product matching
- Centralized failure monitoring
- Containerization using Docker
- Automated cloud scheduling

## Responsible Data Collection

This independent portfolio project uses publicly accessible product information for educational and engineering demonstrations.

Data collection should follow applicable website terms, API permissions and rate limits. Product names, trademarks and images belong to their respective owners.

This project is independently developed and is not affiliated with or endorsed by the companies referenced.

## Author

**Omji Tripathi**

B.Tech Artificial Intelligence & Machine Learning

Lokmanya Tilak College of Engineering, Mumbai University

[LinkedIn](https://www.linkedin.com/in/omji-tripathi-aa456128a/) · [GitHub](https://github.com/OmjiTripathi28)
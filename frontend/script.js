const body = document.body;

const sidebar = document.querySelector(".sidebar");
const menuBtn = document.querySelector(".menu-btn");
const themeBtn = document.querySelector(".theme-btn");
const refreshBtn = document.querySelector(".refresh-btn");
const notificationBtn = document.querySelector(".notification-btn");
const notificationBadge = document.querySelector(".notification-badge");

const searchInput = document.querySelector(".search-box input");
const marketplaceFilter = document.querySelector(".marketplace-filter");
const stockFilter = document.getElementById("stock-filter");
const filterBtn = document.querySelector(".filter-btn");
const exportBtn = document.querySelector(".export-btn");

const tableBody = document.getElementById("product-table-body");

const prevPageBtn = document.getElementById("prev-page");
const nextPageBtn = document.getElementById("next-page");
const currentPageElement = document.getElementById("current-page");
const paginationInfo = document.getElementById("pagination-info");

const pricePeriod = document.getElementById("price-period");

const navItems = document.querySelectorAll(".nav-item");

const DATA_URL = "../data/boat_dashboard.json";

let products = [];
let filteredProducts = [];
let scrapingHistory = [];
let priceHistory = [];

let currentPage = 1;

const productsPerPage = 10;

const charts = {};

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
});

function initializeIcons() {
    if (window.lucide) {
        lucide.createIcons();
    }
}

function showToast(message, type = "info") {

    const existingToast = document.querySelector(".app-toast");

    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement("div");

    toast.className = "app-toast";
    toast.setAttribute("role", "status");
    toast.textContent = message;

    const colors = {
        success: "#059669",
        error: "#dc2626",
        warning: "#b45309",
        info: "#4f46e5"
    };

    Object.assign(toast.style, {
        position: "fixed",
        bottom: "25px",
        right: "25px",
        maxWidth: "calc(100vw - 50px)",
        padding: "14px 22px",
        backgroundColor: colors[type] || colors.info,
        color: "#ffffff",
        borderRadius: "12px",
        fontSize: "14px",
        fontWeight: "500",
        boxShadow: "0 8px 30px rgba(0,0,0,0.18)",
        zIndex: "2000"
    });

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3500);
}

function applyTheme(theme) {

    const isDark = theme === "dark";

    body.classList.toggle("dark-mode", isDark);

    themeBtn.innerHTML = isDark
        ? '<i data-lucide="sun"></i>'
        : '<i data-lucide="moon"></i>';

    themeBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    themeBtn.setAttribute("aria-pressed", String(isDark));

    try {
        localStorage.setItem("theme", theme);
    } catch (error) {
        console.warn("Theme preference could not be saved.");
    }

    initializeIcons();
}

function loadTheme() {

    let savedTheme = "light";

    try {
        savedTheme = localStorage.getItem("theme") || "light";
    } catch (error) {
        console.warn("Theme preference unavailable.");
    }

    applyTheme(savedTheme);
}

themeBtn.addEventListener("click", () => {

    const isDark = body.classList.contains("dark-mode");

    applyTheme(isDark ? "light" : "dark");

    renderCharts();
});

function updateSidebarAccessibility() {

    const isMobile = window.innerWidth <= 1024;

    const isVisible = isMobile
        ? body.classList.contains("sidebar-open")
        : !body.classList.contains("sidebar-collapsed");

    menuBtn.setAttribute("aria-expanded", String(isVisible));

    sidebar.inert = !isVisible;
}

menuBtn.addEventListener("click", () => {

    if (window.innerWidth <= 1024) {
        body.classList.toggle("sidebar-open");
    } else {
        body.classList.toggle("sidebar-collapsed");
    }

    updateSidebarAccessibility();
});

document.addEventListener("click", (event) => {

    if (
        window.innerWidth <= 1024 &&
        !sidebar.contains(event.target) &&
        !menuBtn.contains(event.target)
    ) {
        body.classList.remove("sidebar-open");
        updateSidebarAccessibility();
    }
});

document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {
        body.classList.remove("sidebar-open");
        updateSidebarAccessibility();
        closeNotifications();
    }

    if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
    ) {
        event.preventDefault();
        searchInput.focus();
    }
});

window.addEventListener("resize", () => {

    if (window.innerWidth > 1024) {
        body.classList.remove("sidebar-open");
    } else {
        body.classList.remove("sidebar-collapsed");
    }

    updateSidebarAccessibility();
});

const navigationSections = {
    "Dashboard": ".topbar",
    "Products": ".product-table",
    "Price Intelligence": "#price-trend-chart",
    "Inventory": "#stock-chart",
    "Data Quality": "#data-issues",
    "Scraper Health": "#scraper-chart"
};

navItems.forEach((item) => {

    item.addEventListener("click", (event) => {

        event.preventDefault();

        const sectionName = item.querySelector("span").textContent.trim();

        const selector = navigationSections[sectionName];

                        if (sectionName === "Data Quality") {
            showDataQuality();
            return;
        } {
            showRunHistory();
            return;
        }

        if (sectionName === "Settings") {
            showSettings();
            return;
        }

        if (!selector) {
            return;
        }

        navItems.forEach((link) => {
            link.classList.remove("active");
            link.removeAttribute("aria-current");
        });

        item.classList.add("active");
        item.setAttribute("aria-current", "page");

        const section = document.querySelector(selector);

        if (section) {

            const target = section.closest(".chart-card, .kpi-card") || section;

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

        if (window.innerWidth <= 1024) {
            body.classList.remove("sidebar-open");
            updateSidebarAccessibility();
        }
    });
});

function toNumber(value) {

    if (typeof value === "number") {
        return Number.isFinite(value) ? value : null;
    }

    if (typeof value !== "string" || !value.trim()) {
        return null;
    }

    const cleaned = value.replace(/[₹,]/g, "").trim();

    if (!cleaned) {
        return null;
    }

    const number = Number(cleaned);

    return Number.isFinite(number) ? number : null;
}

function formatCurrency(value) {

    const number = toNumber(value);

    return number !== null
        ? currencyFormatter.format(number)
        : "--";
}

function formatDate(value) {

    if (!value) {
        return "--";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "--";
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function normalizeStock(status) {

    const value = String(status || "")
        .toLowerCase()
        .trim()
        .replace(/[\s_]+/g, "-");

    if (["in-stock", "available"].includes(value)) {
        return "in-stock";
    }

    if (["out-of-stock", "unavailable"].includes(value)) {
        return "out-of-stock";
    }

    return "unknown";
}

function calculateDiscount(mrp, price) {

    const originalPrice = toNumber(mrp);
    const sellingPrice = toNumber(price);

    if (
        originalPrice === null ||
        sellingPrice === null ||
        originalPrice <= 0 ||
        sellingPrice < 0
    ) {
        return null;
    }

    return ((originalPrice - sellingPrice) / originalPrice) * 100;
}

function getQualityIssues(product) {

    const issues = [];

    const price = toNumber(product.price);
    const mrp = toNumber(product.mrp);

    if (!String(product.name || "").trim()) {
        issues.push("Missing product name");
    }

    if (!String(product.brand || "").trim()) {
        issues.push("Missing brand");
    }

    if (!String(product.marketplace || "").trim()) {
        issues.push("Missing marketplace");
    }

    if (price === null || price <= 0) {
        issues.push("Invalid selling price");
    }

    if (mrp === null || mrp <= 0) {
        issues.push("Invalid MRP");
    }

    if (price !== null && mrp !== null && price > mrp) {
        issues.push("Selling price exceeds MRP");
    }

    if (normalizeStock(product.stock) === "unknown") {
        issues.push("Unknown stock status");
    }

    if (formatDate(product.last_updated) === "--") {
        issues.push("Missing or invalid timestamp");
    }

    return issues;
}

function hasPriceChanged(product) {

    const previousPrice = toNumber(product.previous_price);
    const currentPrice = toNumber(product.price);

    return previousPrice !== null &&
        currentPrice !== null &&
        previousPrice > 0 &&
        currentPrice > 0 &&
        previousPrice !== currentPrice;
}

function getLatestRun() {

    return scrapingHistory
        .filter((run) => {

            const date = new Date(run.date);

            return run.date && !Number.isNaN(date.getTime());
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
}

function updateKPIs() {

    const totalProducts = filteredProducts.length;

    const inStock = filteredProducts.filter(
        product => normalizeStock(product.stock) === "in-stock"
    ).length;

    const outOfStock = filteredProducts.filter(
        product => normalizeStock(product.stock) === "out-of-stock"
    ).length;

    const priceChanges = filteredProducts.filter(
        product => hasPriceChanged(product)
    ).length;

    const dataIssues = filteredProducts.filter(
        product => getQualityIssues(product).length > 0
    ).length;

    const latestRun = getLatestRun();

    let successRate = "--";

    if (latestRun) {

        const successful = toNumber(latestRun.successful);
        const failed = toNumber(latestRun.failed);

        if (
            successful !== null &&
            failed !== null &&
            successful >= 0 &&
            failed >= 0 &&
            successful + failed > 0
        ) {
            successRate =
                ((successful / (successful + failed)) * 100).toFixed(1) + "%";
        }
    }

    document.getElementById("total-products").textContent =
        totalProducts.toLocaleString("en-IN");

    document.getElementById("in-stock").textContent =
        inStock.toLocaleString("en-IN");

    document.getElementById("out-of-stock").textContent =
        outOfStock.toLocaleString("en-IN");

    document.getElementById("price-changes").textContent =
        priceChanges.toLocaleString("en-IN");

    document.getElementById("data-issues").textContent =
        dataIssues.toLocaleString("en-IN");

    document.getElementById("success-rate").textContent = successRate;

    const notifications = dataIssues + outOfStock;

    notificationBadge.textContent =
        notifications > 99 ? "99+" : String(notifications);

    notificationBadge.style.display =
        notifications > 0 ? "flex" : "none";
}

function createCell(value) {

    const cell = document.createElement("td");

    cell.textContent = value;

    return cell;
}

function createProductCell(product) {

    const cell = document.createElement("td");

    const wrapper = document.createElement("div");

    wrapper.className = "product-info";

    if (product.image) {

        try {

            const imageUrl = new URL(product.image, document.baseURI);

            if (["https:", "http:"].includes(imageUrl.protocol)) {

                const image = document.createElement("img");

                image.src = imageUrl.href;
                image.alt = product.name || "Product";
                image.loading = "lazy";
                image.referrerPolicy = "no-referrer";

                image.addEventListener("error", () => {
                    image.remove();
                });

                wrapper.appendChild(image);
            }

        } catch (error) {
            console.warn("Invalid product image URL.");
        }
    }

    const details = document.createElement("div");

    const name = document.createElement("p");

    name.className = "product-name";
    name.textContent = product.name || "Unnamed product";
    name.title = name.textContent;

    const id = document.createElement("p");

    id.className = "product-id";
    id.textContent = product.id ?? "--";

    details.append(name, id);

    wrapper.appendChild(details);

    cell.appendChild(wrapper);

    return cell;
}

function createStockCell(product) {

    const cell = document.createElement("td");

    const badge = document.createElement("span");

    const status = normalizeStock(product.stock);

    const labels = {
        "in-stock": "In Stock",
        "out-of-stock": "Out of Stock",
        "unknown": "Unknown"
    };

    badge.className = "status " + status;
    badge.textContent = labels[status];

    cell.appendChild(badge);

    return cell;
}

function createQualityCell(product) {

    const cell = document.createElement("td");

    const issues = getQualityIssues(product);

    const quality = document.createElement("span");

    if (issues.length === 0) {

        quality.textContent = "Good";
        quality.className = "quality-good";

    } else if (issues.length <= 2) {

        quality.textContent = "Review";
        quality.className = "quality-warning";

    } else {

        quality.textContent = "Poor";
        quality.className = "quality-error";
    }

    quality.title = issues.join(" | ") || "No issues detected";

    cell.appendChild(quality);

    return cell;
}

function createActionCell(product) {

    const cell = document.createElement("td");

    if (!product.url) {
        cell.textContent = "--";
        return cell;
    }

    try {

        const url = new URL(product.url);

        if (!["https:", "http:"].includes(url.protocol)) {
            cell.textContent = "--";
            return cell;
        }

        const link = document.createElement("a");

        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.setAttribute("aria-label", "Open product listing");
        link.innerHTML = '<i data-lucide="external-link"></i>';
        link.style.color = "var(--primary)";

        cell.appendChild(link);

    } catch (error) {

        cell.textContent = "--";
    }

    return cell;
}

function renderTable() {

    tableBody.replaceChildren();

    const start = (currentPage - 1) * productsPerPage;

    const end = start + productsPerPage;

    const visibleProducts = filteredProducts.slice(start, end);

    if (visibleProducts.length === 0) {

        const message = products.length === 0
            ? "No product data available"
            : "No matching products found";

        const description = products.length === 0
            ? "Load scraped product data to populate the dashboard"
            : "Try changing your search or filters";

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 11;
        cell.className = "empty-state";

        cell.innerHTML = '<i data-lucide="database"></i>';

        const title = document.createElement("p");
        title.textContent = message;

        const subtitle = document.createElement("span");
        subtitle.textContent = description;

        cell.append(title, subtitle);

        row.appendChild(cell);

        tableBody.appendChild(row);

    } else {

        visibleProducts.forEach((product) => {

            const row = document.createElement("tr");

            const discount = calculateDiscount(
                product.mrp,
                product.price
            );

            const rating = toNumber(product.rating);

            row.append(
                createProductCell(product),
                createCell(product.brand || "--"),
                createCell(product.marketplace || "--"),
                createCell(formatCurrency(product.mrp)),
                createCell(formatCurrency(product.price)),
                createCell(
                    discount !== null
                        ? discount.toFixed(1) + "%"
                        : "--"
                ),
                createCell(
                    rating !== null
                        ? "★ " + rating.toFixed(1)
                        : "--"
                ),
                createStockCell(product),
                createQualityCell(product),
                createCell(formatDate(product.last_updated)),
                createActionCell(product)
            );

            tableBody.appendChild(row);
        });
    }

    updatePagination();

    initializeIcons();
}

function updatePagination() {

    const totalProducts = filteredProducts.length;

    const totalPages = Math.ceil(totalProducts / productsPerPage);

    const start = totalProducts === 0
        ? 0
        : (currentPage - 1) * productsPerPage + 1;

    const end = Math.min(
        currentPage * productsPerPage,
        totalProducts
    );

    paginationInfo.textContent =
        `Showing ${start}-${end} of ${totalProducts} products`;

    currentPageElement.textContent = currentPage;

    prevPageBtn.disabled = currentPage <= 1;

    nextPageBtn.disabled = currentPage >= totalPages;
}

prevPageBtn.addEventListener("click", () => {

    if (currentPage > 1) {
        currentPage--;
        renderTable();
    }
});

nextPageBtn.addEventListener("click", () => {

    const totalPages = Math.ceil(
        filteredProducts.length / productsPerPage
    );

    if (currentPage < totalPages) {
        currentPage++;
        renderTable();
    }
});

function applyFilters() {

    const searchTerm = searchInput.value.trim().toLowerCase();

    const marketplace = marketplaceFilter.value.toLowerCase();

    const stock = stockFilter.value;

    filteredProducts = products.filter((product) => {

        const name = String(product.name || "").toLowerCase();

        const brand = String(product.brand || "").toLowerCase();

        const id = String(product.id ?? "").toLowerCase();

        const productMarketplace =
            String(product.marketplace || "").toLowerCase();

        const matchesSearch =
            name.includes(searchTerm) ||
            brand.includes(searchTerm) ||
            id.includes(searchTerm);

        const matchesMarketplace =
            marketplace === "all" ||
            productMarketplace === marketplace;

        const matchesStock =
            stock === "all" ||
            normalizeStock(product.stock) === stock;

        return matchesSearch &&
            matchesMarketplace &&
            matchesStock;
    });

    currentPage = 1;

    updateKPIs();
    renderTable();
    renderCharts();
    closeNotifications();
}

searchInput.addEventListener("input", applyFilters);

marketplaceFilter.addEventListener("change", applyFilters);

stockFilter.addEventListener("change", applyFilters);

filterBtn.addEventListener("click", () => {

    searchInput.value = "";
    marketplaceFilter.value = "all";
    stockFilter.value = "all";

    applyFilters();

    showToast("All filters cleared.", "success");
});

filterBtn.querySelector("span").textContent = "Reset Filters";

function getThemeColors() {

    const styles = getComputedStyle(body);

    return {
        text: styles.getPropertyValue("--text-secondary").trim(),
        grid: styles.getPropertyValue("--border-color").trim()
    };
}

function clearChart(id) {

    if (charts[id]) {
        charts[id].destroy();
        delete charts[id];
    }

    const canvas = document.getElementById(id);

    const container = canvas.parentElement;

    const emptyMessage = container.querySelector(".chart-empty");

    if (emptyMessage) {
        emptyMessage.remove();
    }

    canvas.hidden = false;

    return canvas;
}

function showEmptyChart(id, message) {

    const canvas = clearChart(id);

    canvas.hidden = true;

    const emptyMessage = document.createElement("div");

    emptyMessage.className = "chart-empty";

    emptyMessage.textContent = message;

    Object.assign(emptyMessage.style, {
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        color: "var(--text-muted)",
        fontSize: "13px",
        padding: "20px",
        border: "1px dashed var(--border-color)",
        borderRadius: "12px"
    });

    canvas.parentElement.appendChild(emptyMessage);
}

function createChart(id, type, labels, datasets) {

    const canvas = clearChart(id);

    if (!window.Chart) {
        showEmptyChart(id, "Chart library unavailable");
        return;
    }

    const colors = getThemeColors();

    const options = {
        responsive: true,
        maintainAspectRatio: false,

        animation: {
            duration: 600
        },

        plugins: {

            legend: {
                position: "bottom",

                labels: {
                    color: colors.text,
                    usePointStyle: true,
                    padding: 18,

                    font: {
                        family: "Inter",
                        size: 12
                    }
                }
            },

            tooltip: {
                backgroundColor: "#0f172a",
                titleColor: "#ffffff",
                bodyColor: "#e2e8f0",
                padding: 12,
                cornerRadius: 8
            }
        }
    };

    if (type !== "doughnut") {

        options.scales = {

            x: {
                grid: {
                    display: false
                },

                ticks: {
                    color: colors.text,
                    maxRotation: 30
                }
            },

            y: {
                beginAtZero: type === "bar",

                grid: {
                    color: colors.grid
                },

                ticks: {
                    color: colors.text
                }
            }
        };

    } else {

        options.cutout = "70%";
    }

    charts[id] = new Chart(canvas, {
        type,
        data: {
            labels,
            datasets
        },
        options
    });
}

function renderStockChart() {

    if (filteredProducts.length === 0) {
        showEmptyChart("stock-chart", "No inventory data available");
        return;
    }

    const inStock = filteredProducts.filter(
        product => normalizeStock(product.stock) === "in-stock"
    ).length;

    const outOfStock = filteredProducts.filter(
        product => normalizeStock(product.stock) === "out-of-stock"
    ).length;

    const unknown = filteredProducts.length - inStock - outOfStock;

    createChart(
        "stock-chart",
        "doughnut",
        ["In Stock", "Out of Stock", "Unknown"],
        [
            {
                data: [inStock, outOfStock, unknown],

                backgroundColor: [
                    "#10b981",
                    "#ef4444",
                    "#f59e0b"
                ],

                borderWidth: 0,
                hoverOffset: 8
            }
        ]
    );
}

function renderMarketplaceChart() {

    if (filteredProducts.length === 0) {

        showEmptyChart(
            "marketplace-chart",
            "No marketplace data available"
        );

        return;
    }

    const counts = new Map();

    filteredProducts.forEach((product) => {

        const marketplace = product.marketplace || "Unknown";

        counts.set(
            marketplace,
            (counts.get(marketplace) || 0) + 1
        );
    });

    createChart(
        "marketplace-chart",
        "bar",
        Array.from(counts.keys()),
        [
            {
                label: "Product Listings",
                data: Array.from(counts.values()),
                backgroundColor: "#6366f1",
                hoverBackgroundColor: "#4f46e5",
                borderRadius: 7,
                maxBarThickness: 50
            }
        ]
    );
}

function renderPriceChart() {

    const days = Number(pricePeriod.value);

    const cutoff = new Date();

    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - days + 1);

    const matchingIds = new Set(
        filteredProducts
            .filter(product => product.id != null)
            .map(product => String(product.id))
    );

    const records = priceHistory.filter((record) => {

        const date = new Date(record.date);

        const price = toNumber(record.price);

        return matchingIds.has(String(record.product_id)) &&
            !Number.isNaN(date.getTime()) &&
            date >= cutoff &&
            date <= new Date() &&
            price !== null &&
            price > 0;
    });

    if (records.length === 0) {

        showEmptyChart(
            "price-trend-chart",
            "Price history will appear after historical scans"
        );

        return;
    }

    const dailyPrices = new Map();

    records.forEach((record) => {

        const date = new Date(record.date);

        const day = new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate()
        ).getTime();

        if (!dailyPrices.has(day)) {
            dailyPrices.set(day, []);
        }

        dailyPrices.get(day).push(toNumber(record.price));
    });

    const dates = Array.from(dailyPrices.keys()).sort((a, b) => a - b);

    const labels = dates.map(date =>
        new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short"
        })
    );

    const averages = dates.map((date) => {

        const prices = dailyPrices.get(date);

        const sum = prices.reduce(
            (total, price) => total + price,
            0
        );

        return Number((sum / prices.length).toFixed(2));
    });

    createChart(
        "price-trend-chart",
        "line",
        labels,
        [
            {
                label: "Average observed price (₹)",
                data: averages,
                borderColor: "#6366f1",
                backgroundColor: "rgba(99, 102, 241, 0.12)",
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 6,
                tension: 0.4,
                fill: true
            }
        ]
    );
}

function renderScraperChart() {

    const history = scrapingHistory
        .filter((run) => {

            const successful = toNumber(run.successful);
            const failed = toNumber(run.failed);

            return run.date &&
                !Number.isNaN(new Date(run.date).getTime()) &&
                successful !== null &&
                failed !== null &&
                successful >= 0 &&
                failed >= 0;
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(-10);

    if (history.length === 0) {

        showEmptyChart(
            "scraper-chart",
            "Scraper performance will appear after the first run"
        );

        return;
    }

    const labels = history.map(run =>
        new Date(run.date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        })
    );

    createChart(
        "scraper-chart",
        "line",
        labels,
        [
            {
                label: "Successful",
                data: history.map(run => toNumber(run.successful)),
                borderColor: "#10b981",
                backgroundColor: "rgba(16, 185, 129, 0.08)",
                borderWidth: 3,
                tension: 0.4,
                fill: true
            },

            {
                label: "Failed",
                data: history.map(run => toNumber(run.failed)),
                borderColor: "#ef4444",
                backgroundColor: "rgba(239, 68, 68, 0.08)",
                borderWidth: 3,
                tension: 0.4,
                fill: true
            }
        ]
    );
}

function renderCharts() {

    renderStockChart();
    renderMarketplaceChart();
    renderPriceChart();
    renderScraperChart();
}

pricePeriod.addEventListener("change", renderPriceChart);

function escapeCSV(value) {

    let text = String(value ?? "");

    if (
        typeof value === "string" &&
        /^[\\t\\r\\n ]*[=+@-]/.test(text)
    ) {
        text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
}

function exportCSV() {

    if (filteredProducts.length === 0) {

        showToast("No products available to export.", "warning");

        return;
    }

    const headers = [
        "Product ID",
        "Product Name",
        "Brand",
        "Marketplace",
        "MRP",
        "Selling Price",
        "Discount Percentage",
        "Rating",
        "Stock Status",
        "Data Quality Issues",
        "Last Updated",
        "Product URL"
    ];

    const rows = filteredProducts.map((product) => {

        const discount = calculateDiscount(
            product.mrp,
            product.price
        );

        return [
            product.id,
            product.name,
            product.brand,
            product.marketplace,
            product.mrp,
            product.price,
            discount !== null ? discount.toFixed(2) : "",
            product.rating,
            normalizeStock(product.stock),
            getQualityIssues(product).join(" | "),
            product.last_updated,
            product.url
        ];
    });

    const csvContent = [headers, ...rows]
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const downloadLink = document.createElement("a");

    const date = new Date().toISOString().split("T")[0];

    downloadLink.href = url;
    downloadLink.download = `Mark8_SHELF_${date}.csv`;

    document.body.appendChild(downloadLink);

    downloadLink.click();
    downloadLink.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);

    showToast("CSV exported successfully.", "success");
}

exportBtn.addEventListener("click", exportCSV);

function closeNotifications() {

    const panel = document.querySelector(".notification-panel");

    if (panel) {
        panel.remove();
    }

    notificationBtn.setAttribute("aria-expanded", "false");
}

function showNotifications() {

    if (document.querySelector(".notification-panel")) {
        closeNotifications();
        return;
    }

    const panel = document.createElement("div");

    panel.className = "notification-panel";

    Object.assign(panel.style, {
        position: "fixed",
        top: "90px",
        right: "25px",
        width: "330px",
        maxWidth: "calc(100vw - 50px)",
        maxHeight: "400px",
        overflowY: "auto",
        padding: "20px",
        background: "var(--surface)",
        border: "1px solid var(--border-color)",
        borderRadius: "16px",
        boxShadow: "var(--shadow-md)",
        zIndex: "1500"
    });

    const heading = document.createElement("h3");

    heading.textContent = "Notifications";
    heading.style.marginBottom = "15px";

    panel.appendChild(heading);

    const alerts = [];

    filteredProducts.forEach((product) => {

        const name = product.name || "Unnamed product";

        if (normalizeStock(product.stock) === "out-of-stock") {
            alerts.push(`${name} is out of stock.`);
        }

        const issues = getQualityIssues(product);

        if (issues.length > 0) {
            alerts.push(`${name}: ${issues.join(", ")}`);
        }
    });

    if (alerts.length === 0) {

        const message = document.createElement("p");

        message.textContent = products.length === 0
            ? "No product data loaded."
            : "No alerts for the current selection.";

        message.style.color = "var(--text-secondary)";
        message.style.fontSize = "13px";

        panel.appendChild(message);

    } else {

        alerts.forEach((alert) => {

            const item = document.createElement("p");

            item.textContent = alert;

            Object.assign(item.style, {
                padding: "12px 0",
                fontSize: "13px",
                color: "var(--text-secondary)",
                borderBottom: "1px solid var(--border-color)"
            });

            panel.appendChild(item);
        });
    }

    document.body.appendChild(panel);

    notificationBtn.setAttribute("aria-expanded", "true");
}

notificationBtn.addEventListener("click", showNotifications);

document.addEventListener("click", (event) => {

    const panel = document.querySelector(".notification-panel");

    if (
        panel &&
        !panel.contains(event.target) &&
        !notificationBtn.contains(event.target)
    ) {
        closeNotifications();
    }
});

async function loadProducts(manualRefresh = false) {

    if (refreshBtn.disabled) {
        return;
    }

    refreshBtn.disabled = true;

    refreshBtn.classList.add("loading");

    refreshBtn.querySelector("span").textContent = "Loading...";

    try {

        const response = await fetch(DATA_URL, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        const records = Array.isArray(data)
            ? data
            : data.products;

        if (
            !Array.isArray(records) ||
            !records.every(record =>
                record !== null &&
                typeof record === "object" &&
                !Array.isArray(record)
            )
        ) {
            throw new Error("Invalid product data format.");
        }

        products = records;

        scrapingHistory = Array.isArray(data.scraping_history)
            ? data.scraping_history.filter(
                run => run && typeof run === "object"
            )
            : [];

        priceHistory = Array.isArray(data.price_history)
            ? data.price_history.filter(
                record => record && typeof record === "object"
            )
            : [];

        applyFilters();

        if (manualRefresh) {

            showToast(
                `${products.length} product records loaded.`,
                "success"
            );
        }

    } catch (error) {

        console.error("Unable to load product data:", error);

        if (manualRefresh) {

            showToast(
                "Unable to refresh data. Check the data source.",
                "error"
            );

        } else {

            showToast(
                "Product data is not available yet.",
                "warning"
            );
        }

    } finally {

        refreshBtn.disabled = false;

        refreshBtn.classList.remove("loading");

        refreshBtn.querySelector("span").textContent = "Refresh Data";
    }
}

refreshBtn.addEventListener("click", () => {
    loadProducts(true);
});

function initializeDashboard() {

    initializeIcons();

    loadTheme();

    updateSidebarAccessibility();

    renderTable();

    renderCharts();

    notificationBadge.style.display = "none";

    loadProducts();
}

const API_URL = "http://127.0.0.1:8000/products";

const isPublicDemo = window.location.hostname.endsWith(".github.io");

const isAdafruit =
    !isPublicDemo &&
    new URLSearchParams(window.location.search)
        .get("source") === "adafruit";

const usdFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
});

let apiTotal = 0;
let apiRecords = [];
let apiSummary = null;
let requestNumber = 0;
let searchTimer;

function formatUSD(value) {
    return value == null ? "--" : usdFormatter.format(value);
}

function setText(id, value) {
    document.getElementById(id).textContent = value;
}

function renderAPICharts(data) {
    const counts = data.stock_counts;

    if (!data.total) {
        showEmptyChart("stock-chart", "No inventory data available");
        showEmptyChart("marketplace-chart", "No products available");
        return;
    }

    createChart(
        "stock-chart",
        "doughnut",
        Object.keys(counts),
        [{
            data: Object.values(counts),
            backgroundColor: [
                "#10b981",
                "#ef4444",
                "#64748b",
                "#6366f1",
                "#f59e0b"
            ],
            borderWidth: 0
        }]
    );

    createChart(
        "marketplace-chart",
        "bar",
        ["Adafruit"],
        [{
            label: "Products",
            data: [data.total],
            backgroundColor: "#6366f1",
            borderRadius: 6
        }]
    );
}

function renderAPIProducts(records) {
    tableBody.replaceChildren();

    if (!records.length) {
        const row = document.createElement("tr");
        const cell = createCell("No matching products found");
        cell.colSpan = 11;
        row.appendChild(cell);
        tableBody.appendChild(row);
        return;
    }

    records.forEach(product => {
        const row = document.createElement("tr");

        const stockCell = createCell(product.stock_status);

        stockCell.style.color =
            product.stock_status === "In Stock"
                ? "#10b981"
                : product.stock_status === "Zero Inventory"
                ? "#ef4444"
                : "#64748b";

        const qualityCell = createCell(
            product.needs_review ? "Review" : "Good"
        );

        qualityCell.style.color =
            product.needs_review ? "#f59e0b" : "#10b981";

        row.append(
            createProductCell(product),
            createCell(product.manufacturer || "Unknown"),
            createCell("Adafruit"),
            createCell(formatUSD(product.regular_price)),
            createCell(formatUSD(product.selling_price)),
            createCell(
                product.discount_percentage == null
                    ? "--"
                    : `${product.discount_percentage}%`
            ),
            createCell("--"),
            stockCell,
            qualityCell,
            createCell("--"),
            createActionCell(product)
        );

        tableBody.appendChild(row);
    });

    initializeIcons();
}

function updateAPIPagination() {
    const start = apiTotal
        ? (currentPage - 1) * productsPerPage + 1
        : 0;

    const end = Math.min(
        currentPage * productsPerPage,
        apiTotal
    );

    paginationInfo.textContent =
        `Showing ${start}-${end} of ${apiTotal} products`;

    currentPageElement.textContent = currentPage;

    prevPageBtn.disabled = currentPage <= 1;

    nextPageBtn.disabled =
        currentPage * productsPerPage >= apiTotal;
}

async function loadAPIProducts(page = 1) {
    const request = ++requestNumber;

    const params = new URLSearchParams({
        page,
        limit: productsPerPage,
        q: searchInput.value.trim(),
        stock: stockFilter.value
    });

    refreshBtn.disabled = true;
    prevPageBtn.disabled = true;
    nextPageBtn.disabled = true;

    try {
        const response = await fetch(`${API_URL}?${params}`);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        if (request !== requestNumber) return;

        if (!data.stock_counts || !Array.isArray(data.products)) {
            throw new Error("Unexpected API response");
        }

        currentPage = data.page;
        apiTotal = data.total;
        apiRecords = data.products;
        apiSummary = data;

        setText("total-products", data.total.toLocaleString("en-US"));
        setText("in-stock", data.stock_counts["In Stock"]);
        setText("out-of-stock", data.stock_counts["Zero Inventory"]);
        setText("data-issues", data.issues);
        setText("price-changes", "--");
        setText("success-rate", "--");

        renderAPIProducts(apiRecords);
        renderAPICharts(data);

    } catch (error) {
        if (request !== requestNumber) return;

        console.error(error);

        showToast(
            "Unable to load products. Check FastAPI server.",
            "error"
        );

    } finally {
        if (request === requestNumber) {
            refreshBtn.disabled = false;
            updateAPIPagination();
        }
    }
}

function bindAPIEvent(element, eventName, callback) {
    element.addEventListener(eventName, event => {
        event.stopImmediatePropagation();
        callback();
    }, true);
}

function exportAPIPage() {
    const rows = [
        [
            "ID",
            "Name",
            "Manufacturer",
            "Regular Price USD",
            "Selling Price USD",
            "Discount",
            "Stock"
        ],
        ...apiRecords.map(product => [
            product.id,
            product.name,
            product.manufacturer,
            product.regular_price,
            product.selling_price,
            product.discount_percentage,
            product.stock_status
        ])
    ];

    const csv = rows.map(row =>
        row.map(escapeCSV).join(",")
    ).join("\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8"
    });

    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = `adafruit-page-${currentPage}.csv`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

marketplaceFilter.replaceChildren(
    new Option("boAt · INR", "all")
);

if (!isPublicDemo) {
    marketplaceFilter.add(
        new Option("Adafruit · USD", "adafruit")
    );
}

if (isPublicDemo) {
    document.querySelector(".page-title p").textContent =
        "Independent portfolio demo · boAt product snapshot";
}

marketplaceFilter.value = isAdafruit ? "adafruit" : "all";

bindAPIEvent(marketplaceFilter, "change", () => {
    const url = new URL(window.location.href);

    if (marketplaceFilter.value === "adafruit") {
        url.searchParams.set("source", "adafruit");
    } else {
        url.searchParams.delete("source");
    }

    window.location.href = url.href;
});

if (isAdafruit) {
    initializeIcons();
    loadTheme();
    updateSidebarAccessibility();

    notificationBadge.style.display = "none";

    stockFilter.replaceChildren(
        new Option("All Status", "all"),
        new Option("In Stock", "In Stock"),
        new Option("Zero Inventory", "Zero Inventory"),
        new Option("Discontinued", "Discontinued"),
        new Option("Coming Soon", "Coming Soon"),
        new Option("Unknown", "Unknown")
    );

    const stockCard = document
        .getElementById("out-of-stock")
        .closest(".kpi-card");

    stockCard.querySelector(".kpi-header span").textContent =
        "Zero Inventory";

    stockCard.querySelector("p").textContent =
        "Products with zero inventory";

    const headers = document.querySelectorAll(".product-table th");

    if (headers.length >= 4) {
        headers[3].textContent = "Regular Price";
    }

    exportBtn.title = "Export current page";

    bindAPIEvent(prevPageBtn, "click", () => {
        if (currentPage > 1) {
            loadAPIProducts(currentPage - 1);
        }
    });

    bindAPIEvent(nextPageBtn, "click", () => {
        if (currentPage * productsPerPage < apiTotal) {
            loadAPIProducts(currentPage + 1);
        }
    });

    bindAPIEvent(searchInput, "input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => loadAPIProducts(1), 350);
    });

    bindAPIEvent(stockFilter, "change", () => {
        loadAPIProducts(1);
    });

    bindAPIEvent(refreshBtn, "click", () => {
        loadAPIProducts(currentPage);
    });

    bindAPIEvent(filterBtn, "click", () => {
        searchInput.value = "";
        stockFilter.value = "all";
        loadAPIProducts(1);
    });

    bindAPIEvent(exportBtn, "click", exportAPIPage);

    bindAPIEvent(notificationBtn, "click", () => {
        if (apiSummary) {
            showToast(`${apiSummary.issues} records require review.`);
        }
    });

    themeBtn.addEventListener("click", () => {
        if (apiSummary) renderAPICharts(apiSummary);
    });

    renderPriceChart();
    renderScraperChart();
    loadAPIProducts();

} else {
    initializeDashboard();
}

function createDashboardDialog(title) {
    const dialog = document.createElement("dialog");

    dialog.className = "dashboard-dialog";

    const header = document.createElement("div");

    header.className = "dialog-header";

    const heading = document.createElement("h2");

    heading.textContent = title;

    const closeButton = document.createElement("button");

    closeButton.className = "dialog-close";
    closeButton.textContent = "×";
    closeButton.setAttribute("aria-label", "Close");

    closeButton.addEventListener("click", () => {
        dialog.close();
    });

    header.append(heading, closeButton);

    dialog.appendChild(header);

    dialog.addEventListener("close", () => {
        dialog.remove();
    });

    document.body.appendChild(dialog);

    return dialog;
}


function showRunHistory() {
    const dialog = createDashboardDialog("Run History");

    const description = document.createElement("p");

    description.className = "dialog-description";

    description.textContent = isAdafruit
        ? "Run history is unavailable for Adafruit."
        : "Historical extraction results for boAt.";

    dialog.appendChild(description);

    if (isAdafruit || scrapingHistory.length === 0) {
        dialog.showModal();
        return;
    }

    const wrapper = document.createElement("div");

    wrapper.className = "history-wrapper";

    const table = document.createElement("table");

    table.className = "history-table";

    const header = table.createTHead().insertRow();

    const headings = [
        "Date",
        "Successful",
        "Failed",
        "Success Rate",
        "Status"
    ];

    headings.forEach(text => {
        const th = document.createElement("th");
        th.textContent = text;
        header.appendChild(th);
    });

    const tbody = table.createTBody();

    const runs = [...scrapingHistory].sort(
        (a, b) => new Date(b.date) - new Date(a.date)
    );

    runs.forEach(run => {
        const row = tbody.insertRow();

        const successful = Number(run.successful);
        const failed = Number(run.failed);

        const total = successful + failed;

        const rate = total
            ? ((successful / total) * 100).toFixed(1) + "%"
            : "--";

        const values = [
            formatDate(run.date),
            successful,
            failed,
            rate,
            total === 0
                ? "No Data"
                : failed === 0
                ? "Success"
                : successful === 0
                ? "Failed"
                : "Partial"
        ];

        values.forEach((value, index) => {
            const cell = row.insertCell();

            cell.textContent = value;

            if (index === 4) {
                cell.style.color =
                    total === 0
                        ? "var(--text-secondary)"
                        : failed === 0
                        ? "var(--success)"
                        : "var(--danger)";

                cell.style.fontWeight = "600";
            }
        });
    });

    wrapper.appendChild(table);
    dialog.appendChild(wrapper);

    dialog.showModal();
}


function showSettings() {
    const dialog = createDashboardDialog("Settings");

    const description = document.createElement("p");

    description.className = "dialog-description";
    description.textContent = "Manage dashboard preferences.";

    dialog.appendChild(description);

    const themeRow = document.createElement("div");

    themeRow.className = "settings-row";

    const label = document.createElement("span");

    label.textContent = "Dark Mode";

    const toggle = document.createElement("input");

    toggle.type = "checkbox";
    toggle.checked = body.classList.contains("dark-mode");
    toggle.setAttribute("aria-label", "Dark Mode");

    toggle.addEventListener("change", () => {
        themeBtn.click();
    });

    themeRow.append(label, toggle);

    dialog.appendChild(themeRow);

    const settings = [
        ["Active Source", isAdafruit ? "Adafruit" : "boAt"],
        ["Currency", isAdafruit ? "USD" : "INR"],
        ["Products Per Page", productsPerPage],
        ["Data Storage", isAdafruit ? "SQLite" : "JSON"]
    ];

    settings.forEach(([key, value]) => {
        const row = document.createElement("div");

        row.className = "settings-row";

        const name = document.createElement("span");
        const detail = document.createElement("strong");

        name.textContent = key;
        detail.textContent = value;

        row.append(name, detail);

        dialog.appendChild(row);
    });

    dialog.showModal();
}

function showDataQuality() {
    const dialog = createDashboardDialog("Data Quality Report");

    const description = document.createElement("p");

    description.className = "dialog-description";

    const records = isAdafruit
        ? apiRecords
        : filteredProducts;

    const flaggedProducts = [];

    records.forEach(product => {
        let issues = [];

        if (isAdafruit) {
            if (product.selling_price == null ||
                product.selling_price <= 0) {
                issues.push("Invalid selling price");
            }

            if (product.regular_price == null ||
                product.regular_price <= 0) {
                issues.push("Invalid regular price");
            }

            if (product.stock_status === "Unknown") {
                issues.push("Unknown stock status");
            }
        } else {
            issues = getQualityIssues(product);
        }

        if (issues.length > 0) {
            flaggedProducts.push({
                name: product.name,
                id: product.id,
                issues: issues
            });
        }
    });

    description.textContent =
        `${flaggedProducts.length} of ${records.length} products require review.`
        + (isAdafruit ? " Current page only." : " Current selection.");

    dialog.appendChild(description);

    if (flaggedProducts.length === 0) {
        const message = document.createElement("p");

        message.textContent = "No data quality issues detected.";
        message.style.color = "var(--success)";

        dialog.appendChild(message);
        dialog.showModal();

        return;
    }

    const wrapper = document.createElement("div");

    wrapper.className = "history-wrapper";

    const table = document.createElement("table");

    table.className = "history-table";

    const header = table.createTHead().insertRow();

    ["Product", "Issue", "Status"].forEach(text => {
        const th = document.createElement("th");

        th.textContent = text;

        header.appendChild(th);
    });

    const tbody = table.createTBody();

    flaggedProducts.forEach(product => {
        const row = tbody.insertRow();

        row.insertCell().textContent = product.name;
        row.insertCell().textContent = product.issues.join(", ");

        const status = row.insertCell();

        status.textContent = "Review";
        status.style.color = "var(--warning)";
        status.style.fontWeight = "600";
    });

    wrapper.appendChild(table);

    dialog.appendChild(wrapper);

    dialog.showModal();
}
import pandas as pd
from pathlib import Path
import numpy as np

file_path = Path(__file__).resolve().parent.parent / "data" / "raw_products.json"

df = pd.read_json(file_path, dtype=False)

print("Original Shape:", df.shape)

columns = [
    "product_id",
    "product_name",
    "product_image",
    "product_manufacturer",
    "product_price",
    "product_sale_price",
    "product_stock",
    "product_url",
    "product_master_category",
    "products_coo",
    "discontinue_status",
    "products_coming_soon",
    "date_added"
]

df = df[columns].copy()

df = df.rename(columns={
    "product_id": "id",
    "product_name": "name",
    "product_image": "image",
    "product_manufacturer": "manufacturer",
    "product_price": "regular_price",
    "product_sale_price": "sale_price",
    "product_stock": "stock",
    "product_url": "url",
    "product_master_category": "category",
    "products_coo": "country",
    "discontinue_status": "status",
    "products_coming_soon": "coming_soon"
})

df["manufacturer"] = df["manufacturer"].fillna("Unknown")

df["country"] = df["country"].fillna("Unknown")

df["regular_price"] = pd.to_numeric(
    df["regular_price"], errors="coerce"
)

df["sale_price"] = pd.to_numeric(
    df["sale_price"], errors="coerce"
)

df["date_added"] = pd.to_datetime(
    df["date_added"], errors="coerce"
)

print("\nDuplicate Product IDs:")
print(df.duplicated(subset=["id"]).sum())

print("\nStock Values:")
print(df["stock"].value_counts().head(15))

print("\nProduct Status:")
print(df["status"].value_counts())

print("\nComing Soon:")
print(df["coming_soon"].value_counts())

print("\nPrice Statistics:")
print(df[["regular_price", "sale_price"]].describe())

print("\nUpdated Data Types:")
print(df.dtypes)

print("\nMissing Values:")
print(df.isnull().sum())

print("\nFinal Shape:", df.shape)

df["stock_quantity"] = pd.to_numeric(
    df["stock"], errors="coerce"
)

conditions = [
    df["status"] == "Discontinued",
    df["coming_soon"] == "1",
    df["stock"].str.strip().str.lower() == "in stock",
    df["stock_quantity"] > 0,
    df["stock_quantity"] == 0
]

choices = [
    "Discontinued",
    "Coming Soon",
    "In Stock",
    "In Stock",
    "Zero Inventory"
]

df["stock_status"] = np.select(
    conditions,
    choices,
    default="Unknown"
)

print("\nStock Classification:")
print(df["stock_status"].value_counts())

valid_sale = (
    (df["sale_price"] > 0) &
    (df["sale_price"] <= df["regular_price"])
)

df["selling_price"] = df["sale_price"].where(
    valid_sale, df["regular_price"]
)

df["discount_percentage"] = (
    (df["regular_price"] - df["selling_price"])
    / df["regular_price"].where(df["regular_price"] > 0)
    * 100
).round(2)

print("\nTop 10 Discounted Products:")

discounted = df[df["discount_percentage"] > 0]

print(
    discounted.nlargest(10, "discount_percentage")[
        ["name", "regular_price", "selling_price", "discount_percentage"]
    ].to_string(index=False)
)


available = df[df["stock_status"] == "In Stock"]

print("\nAvailable Products:", len(available))

expensive = available.sort_values(
    by="selling_price",
    ascending=False
)

print("\nTop 10 Most Expensive Available Products:")

print(
    expensive[["name", "selling_price"]]
    .head(10)
    .to_string(index=False)
)

manufacturer_analysis = df.groupby("manufacturer").agg(
    total_products=("id", "count"),
    average_price=("selling_price", "mean"),
    highest_price=("selling_price", "max"),
    lowest_price=("selling_price", "min")
).round(2)

manufacturer_analysis = manufacturer_analysis.sort_values(
    by="total_products",
    ascending=False
)

print("\nTop 10 Manufacturers by Product Count:")
print(manufacturer_analysis.head(10))


output_path = file_path.parent / "cleaned_products.csv"

df.to_csv(output_path, index=False)

print("\nCleaned dataset saved successfully!")
print("Final Dataset Shape:", df.shape)
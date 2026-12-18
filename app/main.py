
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import sqlite3
import os

app = FastAPI(title="Inventory Management API")

# CORS CONFIGURATION
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# DATABASE LOCATION
DB_PATH = "/data/inventory.db"


# DATABASE CONNECTION
def get_connection():
    os.makedirs("/data", exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


# CREATE DATABASE TABLES
def create_table():
    with get_connection() as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                price REAL NOT NULL,
                category TEXT NOT NULL DEFAULT 'Other'
            )
        """)

        columns = [
            row["name"]
            for row in conn.execute(
                "PRAGMA table_info(products)"
            ).fetchall()
        ]

        if "category" not in columns:
            conn.execute("""
                ALTER TABLE products
                ADD COLUMN category TEXT NOT NULL DEFAULT 'Other'
            """)

        # SUPPLIERS TABLE
        conn.execute("""
            CREATE TABLE IF NOT EXISTS suppliers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                contact_person TEXT NOT NULL,
                email TEXT NOT NULL,
                phone TEXT NOT NULL,
                address TEXT NOT NULL
            )
        """)


create_table()


# PRODUCT VALIDATION MODEL
class Product(BaseModel):
    name: str = Field(min_length=1)
    quantity: int = Field(ge=0)
    price: float = Field(ge=0)
    category: str = Field(default="Other", min_length=1)


# SUPPLIER VALIDATION MODEL
class Supplier(BaseModel):
    name: str = Field(min_length=1)
    contact_person: str = Field(min_length=1)
    email: str = Field(min_length=1)
    phone: str = Field(min_length=1)
    address: str = Field(min_length=1)


# HOME ROUTE
@app.get("/")
def home():
    return {
        "message": "Welcome to Inventory Management API",
        "status": "Running"
    }


# =========================
# PRODUCT API
# =========================

# ADD PRODUCT
@app.post("/products", status_code=201)
def add_product(product: Product):
    name = product.name.strip()
    category = product.category.strip()

    if not name or not category:
        raise HTTPException(
            status_code=422,
            detail="Product name and category cannot be empty"
        )

    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO products (name, quantity, price, category)
            VALUES (?, ?, ?, ?)
            """,
            (
                name,
                product.quantity,
                product.price,
                category
            )
        )

        return {
            "message": "Product added successfully",
            "id": cursor.lastrowid
        }


# GET ALL PRODUCTS
@app.get("/products")
def get_products():
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM products ORDER BY id"
        ).fetchall()

        return [dict(row) for row in rows]


# GET SINGLE PRODUCT
@app.get("/products/{product_id}")
def get_product(product_id: int):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM products WHERE id = ?",
            (product_id,)
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Product not found"
            )

        return dict(row)


# UPDATE PRODUCT
@app.put("/products/{product_id}")
def update_product(product_id: int, product: Product):
    name = product.name.strip()
    category = product.category.strip()

    if not name or not category:
        raise HTTPException(
            status_code=422,
            detail="Product name and category cannot be empty"
        )

    with get_connection() as conn:
        cursor = conn.execute(
            """
            UPDATE products
            SET name = ?,
                quantity = ?,
                price = ?,
                category = ?
            WHERE id = ?
            """,
            (
                name,
                product.quantity,
                product.price,
                category,
                product_id
            )
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Product not found"
            )

        return {"message": "Product updated successfully"}


# DELETE PRODUCT
@app.delete("/products/{product_id}")
def delete_product(product_id: int):
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM products WHERE id = ?",
            (product_id,)
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Product not found"
            )

        return {"message": "Product deleted successfully"}


# =========================
# SUPPLIER API
# =========================

# ADD SUPPLIER
@app.post("/suppliers", status_code=201)
def add_supplier(supplier: Supplier):
    name = supplier.name.strip()
    contact_person = supplier.contact_person.strip()
    email = supplier.email.strip()
    phone = supplier.phone.strip()
    address = supplier.address.strip()

    if not all([name, contact_person, email, phone, address]):
        raise HTTPException(
            status_code=422,
            detail="All supplier fields are required"
        )

    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO suppliers
            (name, contact_person, email, phone, address)
            VALUES (?, ?, ?, ?, ?)
            """,
            (name, contact_person, email, phone, address)
        )

        return {
            "message": "Supplier added successfully",
            "id": cursor.lastrowid
        }


# GET ALL SUPPLIERS
@app.get("/suppliers")
def get_suppliers():
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM suppliers ORDER BY id DESC"
        ).fetchall()

        return [dict(row) for row in rows]


# GET SINGLE SUPPLIER
@app.get("/suppliers/{supplier_id}")
def get_supplier(supplier_id: int):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM suppliers WHERE id = ?",
            (supplier_id,)
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Supplier not found"
            )

        return dict(row)


# UPDATE SUPPLIER
@app.put("/suppliers/{supplier_id}")
def update_supplier(supplier_id: int, supplier: Supplier):
    name = supplier.name.strip()
    contact_person = supplier.contact_person.strip()
    email = supplier.email.strip()
    phone = supplier.phone.strip()
    address = supplier.address.strip()

    if not all([name, contact_person, email, phone, address]):
        raise HTTPException(
            status_code=422,
            detail="All supplier fields are required"
        )

    with get_connection() as conn:
        cursor = conn.execute(
            """
            UPDATE suppliers
            SET name = ?,
                contact_person = ?,
                email = ?,
                phone = ?,
                address = ?
            WHERE id = ?
            """,
            (
                name,
                contact_person,
                email,
                phone,
                address,
                supplier_id
            )
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Supplier not found"
            )

        return {"message": "Supplier updated successfully"}


# DELETE SUPPLIER
@app.delete("/suppliers/{supplier_id}")
def delete_supplier(supplier_id: int):
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM suppliers WHERE id = ?",
            (supplier_id,)
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Supplier not found"
            )

        return {"message": "Supplier deleted successfully"}

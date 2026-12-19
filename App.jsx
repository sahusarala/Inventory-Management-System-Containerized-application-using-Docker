
import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import "./App.css";

const API_URL = "http://localhost:8000";
const categories = ["Electronics", "Furniture", "Accessories", "Other"];

function App() {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [backendStatus, setBackendStatus] = useState("Checking...");
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [supplierLoading, setSupplierLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const [search, setSearch] = useState("");
  const [supplierSearch, setSupplierSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  const [activePage, setActivePage] = useState("dashboard");

  const [helpOpen, setHelpOpen] = useState(false);
  const [helpTopic, setHelpTopic] = useState("getting-started");

  const [activities, setActivities] = useState([
    {
      id: 1,
      title: "Inventory dashboard initialized",
      detail: "System is ready",
      time: "Just now",
      type: "system"
    }
  ]);

  const emptyProduct = {
    name: "",
    category: "Electronics",
    quantity: "",
    price: ""
  };

  const emptySupplier = {
    name: "",
    contact_person: "",
    email: "",
    phone: "",
    address: ""
  };

  const [form, setForm] = useState(emptyProduct);
  const [supplierForm, setSupplierForm] = useState(emptySupplier);

  const pageInfo = {
    dashboard: {
      title: "Inventory Dashboard",
      description:
        "Welcome back! Here's what's happening with your inventory today."
    },
    products: {
      title: "Product Management",
      description: "Add, update, search and manage your products."
    },
    inventory: {
      title: "Stock Management",
      description:
        "Monitor stock levels and identify products that need attention."
    },
    reports: {
      title: "Inventory Reports",
      description:
        "Review inventory valuation and product category summaries."
    },
    suppliers: {
      title: "Supplier Management",
      description:
        "Manage your suppliers and their contact information."
    }
  };

  const helpContent = {
    "getting-started": {
      title: "Getting Started",
      description:
        "Welcome to InvenTrack! Use the Dashboard to view product statistics, stock levels and inventory value."
    },
    add: {
      title: "How to Add a Product",
      description:
        "1. Open Products from the sidebar.\n2. Click Add New Product.\n3. Enter product details.\n4. Click Save Product."
    },
    edit: {
      title: "Edit or Delete Products",
      description:
        "Open Products. Use the pencil icon to edit a product or the delete icon to remove it."
    },
    stock: {
      title: "Manage Low Stock",
      description:
        "Open Inventory to monitor availability. Products with 10 or fewer units are marked Low Stock. Products with zero quantity are marked Out of Stock."
    },
    reports: {
      title: "Understanding Reports",
      description:
        "Open Reports to view category-wise product counts, total quantities and inventory valuation."
    },
    suppliers: {
      title: "Manage Suppliers",
      description:
        "Open Suppliers to add, search, edit or delete supplier records. Supplier details are stored in the database."
    }
  };

  // FETCH PRODUCTS
  async function loadProducts() {
    try {
      const response = await fetch(`${API_URL}/products`);

      if (!response.ok) {
        throw new Error("Unable to load products.");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid product data.");
      }

      setProducts(data);
      setError("");
    } catch (err) {
      setError(err.message || "Backend connection failed.");
    } finally {
      setLoading(false);
    }
  }

  // FETCH SUPPLIERS
  async function loadSuppliers() {
    try {
      setSupplierLoading(true);

      const response = await fetch(`${API_URL}/suppliers`);

      if (!response.ok) {
        throw new Error("Unable to load suppliers.");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid supplier data.");
      }

      setSuppliers(data);
    } catch (err) {
      setError(err.message || "Unable to load suppliers.");
    } finally {
      setSupplierLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
    loadSuppliers();
  }, []);

  // LIVE DATE, TIME AND BACKEND STATUS
  useEffect(() => {
    const updateDateTime = () => {
      setCurrentDateTime(new Date());
    };

    const checkBackend = async () => {
      try {
        const response = await fetch(`${API_URL}/products`);

        if (response.ok) {
          setBackendStatus("Backend Online");
        } else {
          setBackendStatus("Backend Offline");
        }
      } catch (error) {
        setBackendStatus("Backend Offline");
      }
    };

    updateDateTime();
    checkBackend();

    const clockInterval = setInterval(updateDateTime, 1000);
    const backendInterval = setInterval(checkBackend, 10000);

    return () => {
      clearInterval(clockInterval);
      clearInterval(backendInterval);
    };
  }, []);

  // DASHBOARD CALCULATIONS
  const totalStock = products.reduce(
    (sum, p) => sum + Number(p.quantity || 0),
    0
  );

  const lowStock = products.filter(
    p => Number(p.quantity) > 0 && Number(p.quantity) <= 10
  ).length;

  const outOfStock = products.filter(
    p => Number(p.quantity) === 0
  ).length;

  const inventoryValue = products.reduce(
    (sum, p) =>
      sum + Number(p.quantity || 0) * Number(p.price || 0),
    0
  );

  const inStock = products.filter(
    p => Number(p.quantity) > 10
  ).length;

  const filtered = products.filter(p =>
    (p.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (p.category || "Other").toLowerCase().includes(search.toLowerCase())
  );

  const filteredSuppliers = suppliers.filter(s =>
    [s.name, s.contact_person, s.email, s.phone]
      .some(value =>
        (value || "").toLowerCase().includes(supplierSearch.toLowerCase())
      )
  );

  const categoryData = categories.map(category => {
    const categoryProducts = products.filter(
      p => (p.category || "Other") === category
    );

    return {
      name: category,
      count: categoryProducts.length,
      quantity: categoryProducts.reduce(
        (sum, p) => sum + Number(p.quantity || 0),
        0
      ),
      value: categoryProducts.reduce(
        (sum, p) =>
          sum + Number(p.quantity || 0) * Number(p.price || 0),
        0
      )
    };
  });

  const maxCategory = Math.max(
    ...categoryData.map(c => c.count),
    1
  );

  function addActivity(title, detail, type = "product") {
    setActivities(prev => [
      {
        id: Date.now(),
        title,
        detail,
        time: "Just now",
        type
      },
      ...prev
    ].slice(0, 5));
  }

  function navigateTo(page) {
    setActivePage(page);
    setSearch("");
    setSupplierSearch("");
    setError("");
    setShowForm(false);
    setShowSupplierForm(false);

    if (page === "suppliers") {
      loadSuppliers();
    }
  }

  const currency = value =>
    "₹" + Number(value || 0).toLocaleString("en-IN");

  // EXPORT REPORTS
  function getReportFileDate() {
    return new Date().toISOString().slice(0, 10);
  }

  function exportReportToExcel() {
    const generatedAt = new Date().toLocaleString("en-IN");
    const summaryRows = [
      ["Inventory Report"],
      ["Generated On", generatedAt],
      ["Total Products", products.length],
      ["Total Stock Units", totalStock],
      ["Inventory Value (INR)", inventoryValue],
      ["Categories With Products", categoryData.filter(item => item.count > 0).length]
    ];

    const categoryRows = [
      ["Category", "Product Count", "Total Quantity", "Inventory Value (INR)"],
      ...categoryData.map(item => [item.name, item.count, item.quantity, item.value]),
      ["Total", products.length, totalStock, inventoryValue]
    ];

    const productRows = [
      ["Product", "Category", "Quantity", "Unit Price (INR)", "Total Value (INR)"],
      ...products.map(product => {
        const quantity = Number(product.quantity || 0);
        const price = Number(product.price || 0);
        return [product.name || "", product.category || "Other", quantity, price, quantity * price];
      })
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(summaryRows), "Summary");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(categoryRows), "Category Report");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(productRows), "Product Details");
    XLSX.writeFile(workbook, `Inventory_Report_${getReportFileDate()}.xlsx`);
  }

  function exportReportToPDF() {
    const doc = new jsPDF();
    const generatedAt = new Date().toLocaleString("en-IN");

    doc.setFontSize(18);
    doc.text("InvenTrack - Inventory Report", 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated on: ${generatedAt}`, 14, 26);

    autoTable(doc, {
      startY: 34,
      head: [["Report Metric", "Value"]],
      body: [
        ["Total Products", String(products.length)],
        ["Total Stock Units", String(totalStock)],
        [`Inventory Value`, `INR ${Number(inventoryValue || 0).toLocaleString("en-IN")}`],
        ["Categories With Products", String(categoryData.filter(item => item.count > 0).length)]
      ],
      theme: "grid",
      headStyles: { fillColor: [48, 75, 139] }
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 10,
      head: [["Category", "Product Count", "Total Quantity", "Inventory Value"]],
      body: [
        ...categoryData.map(item => [item.name, String(item.count), String(item.quantity), `INR ${Number(item.value || 0).toLocaleString("en-IN")}`]),
        ["Total", String(products.length), String(totalStock), `INR ${Number(inventoryValue || 0).toLocaleString("en-IN")}`]
      ],
      theme: "grid",
      headStyles: { fillColor: [48, 75, 139] },
      styles: { fontSize: 9 }
    });

    doc.save(`Inventory_Report_${getReportFileDate()}.pdf`);
  }

  // PRODUCT FORM
  function openAdd() {
    setEditing(null);
    setForm(emptyProduct);
    setError("");
    setShowForm(true);
  }

  function openEdit(product) {
    setEditing(product.id);

    setForm({
      name: product.name,
      category: product.category || "Other",
      quantity: String(product.quantity),
      price: String(product.price)
    });

    setError("");
    setShowForm(true);
  }

  async function saveProduct(e) {
    e.preventDefault();

    const quantity = Number(form.quantity);
    const price = Number(form.price);

    if (
      !form.name.trim() ||
      form.quantity === "" ||
      form.price === "" ||
      !Number.isFinite(quantity) ||
      !Number.isFinite(price) ||
      quantity < 0 ||
      price < 0
    ) {
      setError("Please enter valid product details.");
      return;
    }

    const productData = {
      name: form.name.trim(),
      category: form.category,
      quantity,
      price
    };

    try {
      setSaving(true);
      setError("");

      const url =
        editing !== null
          ? `${API_URL}/products/${editing}`
          : `${API_URL}/products`;

      const response = await fetch(url, {
        method: editing !== null ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productData)
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save product.");
      }

      addActivity(
        editing !== null ? "Product updated" : "New product added",
        form.name,
        editing !== null ? "edit" : "product"
      );

      await loadProducts();
      setShowForm(false);
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(id) {
    const product = products.find(p => p.id === id);

    if (!product || !window.confirm(`Delete ${product.name}?`)) {
      return;
    }

    try {
      setDeleting(id);

      const response = await fetch(`${API_URL}/products/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Unable to delete product.");
      }

      addActivity("Product deleted", product.name, "delete");
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(null);
    }
  }

  // SUPPLIER FORM
  function openAddSupplier() {
    setEditingSupplier(null);
    setSupplierForm(emptySupplier);
    setError("");
    setShowSupplierForm(true);
  }

  function openEditSupplier(supplier) {
    setEditingSupplier(supplier.id);

    setSupplierForm({
      name: supplier.name,
      contact_person: supplier.contact_person,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address
    });

    setError("");
    setShowSupplierForm(true);
  }

  async function saveSupplier(e) {
    e.preventDefault();

    const supplierData = {
      name: supplierForm.name.trim(),
      contact_person: supplierForm.contact_person.trim(),
      email: supplierForm.email.trim(),
      phone: supplierForm.phone.trim(),
      address: supplierForm.address.trim()
    };

    if (
      !supplierData.name ||
      !supplierData.contact_person ||
      !supplierData.email ||
      !supplierData.phone ||
      !supplierData.address
    ) {
      setError("Please fill in all supplier details.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const url =
        editingSupplier !== null
          ? `${API_URL}/suppliers/${editingSupplier}`
          : `${API_URL}/suppliers`;

      const response = await fetch(url, {
        method: editingSupplier !== null ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(supplierData)
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to save supplier.");
      }

      addActivity(
        editingSupplier !== null
          ? "Supplier updated"
          : "New supplier added",
        supplierData.name,
        "supplier"
      );

      await loadSuppliers();
      setShowSupplierForm(false);
      setSupplierForm(emptySupplier);
    } catch (err) {
      setError(err.message || "Unable to save supplier.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSupplier(id) {
    const supplier = suppliers.find(s => s.id === id);

    if (
      !supplier ||
      !window.confirm(`Delete supplier ${supplier.name}?`)
    ) {
      return;
    }

    try {
      setDeleting(id);

      const response = await fetch(`${API_URL}/suppliers/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Unable to delete supplier.");
      }

      addActivity("Supplier deleted", supplier.name, "delete");
      await loadSuppliers();
    } catch (err) {
      setError(err.message || "Unable to delete supplier.");
    } finally {
      setDeleting(null);
    }
  }

  // STOCK STATUS
  function getStatus(quantity) {
    const stock = Number(quantity);

    if (stock === 0) return "Out of Stock";
    if (stock <= 10) return "Low Stock";

    return "In Stock";
  }

  // PRODUCT TABLE
  function renderProductTable(showActions = true) {
    const list = showActions ? filtered : products;

    return (
      <>
        {showActions && (
          <div className="table-toolbar">
            <div className="search-wrap">
              <span>⌕</span>
              <input
                className="search-input"
                placeholder="Search by product or category..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <span className="product-count">
              Showing <strong>{list.length}</strong> of {products.length} products
            </span>
          </div>
        )}

        {loading && <p style={{ padding: 15 }}>Loading products...</p>}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>PRODUCT DETAILS</th>
                <th>CATEGORY</th>
                <th>QUANTITY</th>
                <th>UNIT PRICE</th>
                <th>STOCK STATUS</th>
                {showActions && <th>ACTIONS</th>}
              </tr>
            </thead>

            <tbody>
              {list.map(product => (
                <tr key={product.id}>
                  <td>
                    <div className="product-name">
                      <div className="product-icon">▣</div>
                      <div>
                        <strong>{product.name}</strong>
                        <span>ID: INV-{String(product.id).slice(-5)}</span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span className="category-tag">
                      {product.category || "Other"}
                    </span>
                  </td>

                  <td>
                    <strong className="quantity-value">
                      {product.quantity}
                    </strong>
                    <span className="units-label"> units</span>
                  </td>

                  <td className="price-value">
                    {currency(product.price)}
                  </td>

                  <td>
                    <span
                      className={`status ${getStatus(product.quantity)
                        .toLowerCase().replaceAll(" ", "-")}`}
                    >
                      <i />
                      {getStatus(product.quantity)}
                    </span>
                  </td>

                  {showActions && (
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="action-button"
                          onClick={() => openEdit(product)}
                          title="Edit product"
                        >
                          ✎
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => deleteProduct(product.id)}
                          disabled={deleting === product.id}
                          title="Delete product"
                        >
                          {deleting === product.id ? "..." : "⌫"}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {!loading && list.length === 0 && (
                <tr>
                  <td colSpan={showActions ? 6 : 5} className="empty-state">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Inventory data · Connected to database</span>
          <span>{list.length} records displayed</span>
        </div>
      </>
    );
  }

  // DASHBOARD
  function renderDashboard() {
    return (
      <>
        <section className="stats-grid">
          {[
            ["Total Products", products.length, "▦", "purple", "Products in catalog"],
            ["Total Stock Units", totalStock, "▤", "blue", "Units across all products"],
            ["Low Stock Items", lowStock + outOfStock, "⚠", "orange", "Require your attention"],
            ["Inventory Value", currency(inventoryValue), "₹", "green", "Total stock valuation"]
          ].map(([title, value, icon, color, description]) => (
            <div className="stat-card" key={title}>
              <div className="stat-heading">
                <span>{title}</span>
                <div className={`stat-icon ${color}`}>{icon}</div>
              </div>
              <h2>{value}</h2>
              <div className="stat-foot">{description}</div>
              <div className={`card-accent ${color}-accent`} />
            </div>
          ))}
        </section>

        <section className="analytics-grid">
          <div className="panel category-panel">
            <div className="panel-heading">
              <div>
                <h3>Product Categories</h3>
                <p>Product distribution by category</p>
              </div>
              <span className="panel-menu">•••</span>
            </div>

            <div className="category-chart">
              <div className="category-bars">
                {categoryData.map((item, index) => (
                  <div className="bar-column" key={item.name}>
                    <strong>{item.count}</strong>
                    <div className="bar-track">
                      <div
                        className={`bar-fill bar-${index}`}
                        style={{
                          height: `${Math.max(
                            (item.count / maxCategory) * 100,
                            item.count ? 12 : 0
                          )}%`
                        }}
                      />
                    </div>
                    <span>
                      {item.name === "Accessories" ? "Access." : item.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel stock-panel">
            <div className="panel-heading">
              <div>
                <h3>Stock Health</h3>
                <p>Current product availability</p>
              </div>
              <span className="panel-menu">•••</span>
            </div>

            <div className="stock-content">
              <div
                className="stock-donut"
                style={{
                  background: `conic-gradient(
                    #26a77b 0 ${products.length ? inStock / products.length * 100 : 0}%,
                    #efa53e ${products.length ? inStock / products.length * 100 : 0}% ${products.length ? (inStock + lowStock) / products.length * 100 : 0}%,
                    #e36d72 ${products.length ? (inStock + lowStock) / products.length * 100 : 0}% 100%
                  )`
                }}
              >
                <div className="donut-inner">
                  <strong>{products.length}</strong>
                  <span>Products</span>
                </div>
              </div>

              <div className="stock-legend">
                <div><span className="legend-dot green-dot" /><span>In Stock</span><strong>{inStock}</strong></div>
                <div><span className="legend-dot orange-dot" /><span>Low Stock</span><strong>{lowStock}</strong></div>
                <div><span className="legend-dot red-dot" /><span>Out of Stock</span><strong>{outOfStock}</strong></div>
              </div>
            </div>
          </div>

          <div className="panel activity-panel">
            <div className="panel-heading">
              <div>
                <h3>Recent Activity</h3>
                <p>Latest inventory updates</p>
              </div>
              <span className="activity-live">LIVE</span>
            </div>

            <div className="activity-list">
              {activities.map(item => (
                <div className="activity-item" key={item.id}>
                  <div className={`activity-icon ${item.type}`}>
                    {item.type === "delete" ? "−" :
                     item.type === "edit" ? "✎" :
                     item.type === "system" ? "✓" : "+"}
                  </div>
                  <div className="activity-copy">
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </div>
                  <time>{item.time}</time>
                </div>
              ))}
            </div>
          </div>
        </section>
      </>
    );
  }

  // PRODUCTS PAGE
  function renderProducts() {
    return (
      <section className="products-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">PRODUCT CATALOG</div>
            <h2>All Products</h2>
            <p>View, add, edit and delete your products.</p>
          </div>
          <span className="total-label">{products.length} TOTAL PRODUCTS</span>
        </div>
        {renderProductTable(true)}
      </section>
    );
  }

  // INVENTORY PAGE
  function renderInventory() {
    return (
      <>
        <section className="stats-grid">
          {[
            ["In Stock Products", inStock, "✓", "green", "More than 10 units available"],
            ["Low Stock Products", lowStock, "⚠", "orange", "10 units or fewer"],
            ["Out of Stock", outOfStock, "!", "purple", "Products with zero quantity"],
            ["Total Stock Units", totalStock, "▤", "blue", "Across all products"]
          ].map(([title, value, icon, color, description]) => (
            <div className="stat-card" key={title}>
              <div className="stat-heading">
                <span>{title}</span>
                <div className={`stat-icon ${color}`}>{icon}</div>
              </div>
              <h2>{value}</h2>
              <div className="stat-foot">{description}</div>
              <div className={`card-accent ${color}-accent`} />
            </div>
          ))}
        </section>

        <section className="products-section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">STOCK MONITORING</div>
              <h2>Current Stock Overview</h2>
              <p>Monitor the availability of every product.</p>
            </div>
          </div>
          {renderProductTable(false)}
        </section>
      </>
    );
  }

  // REPORTS PAGE
  function renderReports() {
    return (
      <>
        <section className="stats-grid">
          {[
            ["Total Products", products.length, "▦", "purple", "Products in catalog"],
            ["Total Stock Units", totalStock, "▤", "blue", "Total available quantity"],
            ["Inventory Value", currency(inventoryValue), "₹", "green", "Quantity × unit price"],
            ["Categories", categoryData.filter(c => c.count > 0).length, "▤", "orange", "Categories with products"]
          ].map(([title, value, icon, color, description]) => (
            <div className="stat-card" key={title}>
              <div className="stat-heading">
                <span>{title}</span>
                <div className={`stat-icon ${color}`}>{icon}</div>
              </div>
              <h2>{value}</h2>
              <div className="stat-foot">{description}</div>
              <div className={`card-accent ${color}-accent`} />
            </div>
          ))}
        </section>

        <section className="products-section">
          <div className="section-heading report-heading">
            <div>
              <div className="eyebrow">REPORT SUMMARY</div>
              <h2>Category-wise Inventory Report</h2>
              <p>Product count, stock quantity and valuation by category.</p>
            </div>
            <div className="report-export-actions">
              <button type="button" className="export-button export-pdf" onClick={exportReportToPDF}>
                <span>↓</span> Export PDF
              </button>
              <button type="button" className="export-button export-excel" onClick={exportReportToExcel}>
                <span>▦</span> Export Excel
              </button>
            </div>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>CATEGORY</th>
                  <th>PRODUCT COUNT</th>
                  <th>TOTAL QUANTITY</th>
                  <th>INVENTORY VALUE</th>
                </tr>
              </thead>
              <tbody>
                {categoryData.map(item => (
                  <tr key={item.name}>
                    <td><span className="category-tag">{item.name}</span></td>
                    <td>{item.count}</td>
                    <td>{item.quantity}</td>
                    <td className="price-value">{currency(item.value)}</td>
                  </tr>
                ))}
                <tr>
                  <td><strong>Total</strong></td>
                  <td><strong>{products.length}</strong></td>
                  <td><strong>{totalStock}</strong></td>
                  <td className="price-value"><strong>{currency(inventoryValue)}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  }

  // SUPPLIERS PAGE
  function renderSuppliers() {
    return (
      <section className="products-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">SUPPLIER DIRECTORY</div>
            <h2>All Suppliers</h2>
            <p>Manage supplier details and contact information.</p>
          </div>

          <button
            type="button"
            className="add-button"
            onClick={openAddSupplier}
          >
            <span>＋</span> Add Supplier
          </button>
        </div>

        <div className="table-toolbar">
          <div className="search-wrap">
            <span>⌕</span>
            <input
              className="search-input"
              placeholder="Search suppliers..."
              value={supplierSearch}
              onChange={e => setSupplierSearch(e.target.value)}
            />
          </div>

          <span className="product-count">
            Showing <strong>{filteredSuppliers.length}</strong> of {suppliers.length} suppliers
          </span>
        </div>

        {supplierLoading && (
          <p style={{ padding: 15 }}>Loading suppliers...</p>
        )}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>SUPPLIER NAME</th>
                <th>CONTACT PERSON</th>
                <th>EMAIL</th>
                <th>PHONE</th>
                <th>ADDRESS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredSuppliers.map(supplier => (
                <tr key={supplier.id}>
                  <td>
                    <div className="product-name">
                      <div className="product-icon">S</div>
                      <div>
                        <strong>{supplier.name}</strong>
                        <span>SUP-{String(supplier.id).padStart(4, "0")}</span>
                      </div>
                    </div>
                  </td>

                  <td>{supplier.contact_person}</td>
                  <td>{supplier.email}</td>
                  <td>{supplier.phone}</td>
                  <td>{supplier.address}</td>

                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="action-button"
                        title="Edit supplier"
                        onClick={() => openEditSupplier(supplier)}
                      >
                        ✎
                      </button>

                      <button
                        type="button"
                        className="delete-button"
                        title="Delete supplier"
                        disabled={deleting === supplier.id}
                        onClick={() => deleteSupplier(supplier.id)}
                      >
                        {deleting === supplier.id ? "..." : "⌫"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!supplierLoading && filteredSuppliers.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No suppliers found. Click Add Supplier to create your first supplier.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Supplier data · Connected to database</span>
          <span>{filteredSuppliers.length} records displayed</span>
        </div>
      </section>
    );
  }

  // HELP CENTER
  function renderHelpCenter() {
    return (
      <div className="help-backdrop" onClick={() => setHelpOpen(false)}>
        <div className="help-modal" onClick={e => e.stopPropagation()}>
          <div className="help-modal-header">
            <div>
              <div className="help-modal-icon">?</div>
              <h2>Help & Support</h2>
              <p>How can we help you today?</p>
            </div>

            <button
              type="button"
              className="help-close"
              onClick={() => setHelpOpen(false)}
            >
              ×
            </button>
          </div>

          <div className="help-body">
            <div className="help-topics">
              {[
                ["getting-started", "Getting Started"],
                ["add", "Add a Product"],
                ["edit", "Edit or Delete Products"],
                ["stock", "Manage Low Stock"],
                ["reports", "Understanding Reports"],
                ["suppliers", "Manage Suppliers"]
              ].map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  className={`help-topic ${helpTopic === id ? "selected" : ""}`}
                  onClick={() => setHelpTopic(id)}
                >
                  <span>›</span>{label}
                </button>
              ))}
            </div>

            <div className="help-answer">
              <span className="help-answer-label">HELP GUIDE</span>
              <h3>{helpContent[helpTopic].title}</h3>
              <p>{helpContent[helpTopic].description}</p>
            </div>
          </div>

          <div className="help-modal-footer">
            <span>InvenTrack · Inventory Management System</span>
            <button type="button" onClick={() => setHelpOpen(false)}>
              Got it
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderActivePage() {
    switch (activePage) {
      case "dashboard": return renderDashboard();
      case "products": return renderProducts();
      case "inventory": return renderInventory();
      case "reports": return renderReports();
      case "suppliers": return renderSuppliers();
      default: return renderDashboard();
    }
  }

  return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">I</div>
          <div className="brand-copy">
            <h2>InvenTrack</h2>
            <span>INVENTORY SUITE</span>
          </div>
        </div>

        {/* WORKSPACE LABEL REMOVED */}

        <p className="nav-label">MAIN MENU</p>

        {[
          ["dashboard", "Dashboard", "▦"],
          ["products", "Products", "▣"],
          ["inventory", "Inventory", "▤"],
          ["suppliers", "Suppliers", "♙"],
          ["reports", "Reports", "◷"]
        ].map(([id, name, icon]) => (
          <button
            key={id}
            type="button"
            className={`nav-item ${activePage === id ? "active" : ""}`}
            onClick={() => navigateTo(id)}
          >
            <span className="nav-icon">{icon}</span>
            <span>{name}</span>

            {id === "products" && (
              <span className="nav-count">{products.length}</span>
            )}

            {id === "suppliers" && (
              <span className="nav-count">{suppliers.length}</span>
            )}
          </button>
        ))}

        <div className="sidebar-spacer" />

        <button
          type="button"
          className="sidebar-help"
          onClick={() => setHelpOpen(true)}
        >
          <div className="help-icon">?</div>
          <strong>Need assistance?</strong>
          <p>Manage your inventory with confidence.</p>
          <span className="help-link">Open Help Center →</span>
        </button>

        <div className="sidebar-profile">
          <div className="profile-avatar">A</div>
          <div className="profile-copy">
            <strong>Admin User</strong>
            <span>Administrator</span>
          </div>
          <span className="profile-menu">•••</span>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>InvenTrack</span>
            <b>/</b>
            <strong>{pageInfo[activePage].title}</strong>
          </div>

          <div className="topbar-right">
            <div className="system-status">
              <span
                className={
                  backendStatus === "Backend Online"
                    ? "backend-online"
                    : backendStatus === "Checking..."
                    ? "backend-checking"
                    : "backend-offline"
                }
              />
              {backendStatus}
            </div>

            <div className="header-datetime">
              <span className="date-icon">▦</span>

              <div className="datetime-content">
                <strong>
                  {currentDateTime.toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true
                  })}
                </strong>

                <span>
                  {currentDateTime.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                  })}
                </span>
              </div>
            </div>
          </div>
        </header>

        <div className="page-intro">
          <div>
            <div className="eyebrow">INVENTORY MANAGEMENT</div>
            <h1>{pageInfo[activePage].title}</h1>
            <p>{pageInfo[activePage].description}</p>
          </div>

          {(activePage === "dashboard" || activePage === "products") && (
            <button
              type="button"
              className="add-button"
              onClick={openAdd}
            >
              <span>＋</span> Add New Product
            </button>
          )}
        </div>

        {error && (
          <p style={{ color: "#ff7777", padding: 10 }}>{error}</p>
        )}

        {renderActivePage()}

        <footer>
          © 2026 InvenTrack <span>•</span> Inventory Management System
          <span className="footer-right">
            Built for smarter inventory management
          </span>
        </footer>
      </main>

      {/* HELP POPUP */}
      {helpOpen && renderHelpCenter()}

      {/* PRODUCT MODAL */}
      {showForm && (
        <div className="modal-backdrop">
          <form className="product-form" onSubmit={saveProduct}>
            <div className="modal-heading">
              <div className="modal-icon">▣</div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <h2>{editing !== null ? "Edit Product" : "Add New Product"}</h2>
            <p>Enter the product details below.</p>

            <label>Product Name</label>
            <input
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Wireless Keyboard"
            />

            <label>Category</label>
            <select
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
            >
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <div className="form-row">
              <div>
                <label>Quantity</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.quantity}
                  onChange={e => setForm({ ...form, quantity: e.target.value })}
                />
              </div>

              <div>
                <label>Unit Price (₹)</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={e => setForm({ ...form, price: e.target.value })}
                />
              </div>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button type="submit" className="add-button" disabled={saving}>
                {saving ? "Saving..." : editing !== null ? "Update Product" : "Save Product"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUPPLIER MODAL */}
      {showSupplierForm && (
        <div className="modal-backdrop">
          <form className="product-form" onSubmit={saveSupplier}>
            <div className="modal-heading">
              <div className="modal-icon">S</div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowSupplierForm(false)}
              >
                ×
              </button>
            </div>

            <h2>
              {editingSupplier !== null ? "Edit Supplier" : "Add New Supplier"}
            </h2>
            <p>Enter the supplier's contact information.</p>

            <label>Supplier Name</label>
            <input
              required
              placeholder="Enter supplier company name"
              value={supplierForm.name}
              onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })}
            />

            <label>Contact Person</label>
            <input
              required
              placeholder="Enter contact person's name"
              value={supplierForm.contact_person}
              onChange={e => setSupplierForm({ ...supplierForm, contact_person: e.target.value })}
            />

            <label>Email Address</label>
            <input
              required
              type="email"
              placeholder="supplier@example.com"
              value={supplierForm.email}
              onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })}
            />

            <label>Phone Number</label>
            <input
              required
              type="tel"
              placeholder="Enter phone number"
              value={supplierForm.phone}
              onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })}
            />

            <label>Address</label>
            <textarea
              required
              placeholder="Enter supplier address"
              rows="3"
              value={supplierForm.address}
              onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })}
            />

            <div className="form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setShowSupplierForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button type="submit" className="add-button" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingSupplier !== null
                  ? "Update Supplier"
                  : "Save Supplier"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;

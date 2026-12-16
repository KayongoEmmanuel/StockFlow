const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const tokenKey = "stockflow.token";
const userKey = "stockflow.user";
const pageSize = 10;

let productPage = 1;
let orderPage = 1;
let products = [];
let orders = [];
let productPageCount = 0;
let orderPageCount = 0;
let authMode = "login";
let productSearchTimer;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function money(value) {
  return `USh ${Number(value || 0).toLocaleString("en-UG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function toast(message) {
  $("#toastMessage").textContent = message;
  $("#toast").classList.add("show");
  window.setTimeout(() => $("#toast").classList.remove("show"), 3200);
}

function setAuthenticated(user) {
  sessionStorage.setItem(userKey, JSON.stringify(user));
  $("#authScreen").hidden = true;
  $(".app-shell").hidden = false;
  const name = user?.name || "there";
  $("#welcomeName").textContent = name.split(" ")[0];
  $("#profileName").textContent = name;
  $("#profileRole").textContent = user?.role || "Signed in";
  $("#profileAvatar").textContent = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

function showAuth() {
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(userKey);
  $(".app-shell").hidden = true;
  $("#authScreen").hidden = false;
  setAuthMode("login");
}

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === "register";
  $("#authEyebrow").textContent = registering ? "GET STARTED" : "WELCOME BACK";
  $("#authTitle").textContent = registering ? "Create your account" : "Sign in to StockFlow";
  $("#authSubtitle").textContent = registering
    ? "Register to manage your inventory."
    : "Use your account to access your inventory.";
  $("#authNameField").hidden = !registering;
  $("#authNameField input").required = registering;
  $("#authSubmit").textContent = registering ? "Create account" : "Sign in";
  $("#authSwitch").textContent = registering
    ? "Already registered? Sign in"
    : "Need an account? Register";
  $("#authError").hidden = true;
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = sessionStorage.getItem(tokenKey);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, { ...options, headers });
  const bodyText = await response.text();
  let body = {};
  if (bodyText) {
    try {
      body = JSON.parse(bodyText);
    } catch {
      body = { message: bodyText };
    }
  }

  if (response.status === 401 && token) {
    showAuth();
    throw new Error(body.message || "Your session has expired. Please sign in again.");
  }
  if (!response.ok) {
    const error = new Error(body.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return body;
}

function showPage(page) {
  if (page === "inventory") page = "products";
  $$(".page-view").forEach(element => element.classList.toggle("active", element.id === `page-${page}`));
  $$(".nav-link[data-page]").forEach(element => element.classList.toggle("active", element.dataset.page === page));
  $("#breadcrumbCurrent").textContent = page.charAt(0).toUpperCase() + page.slice(1);
  $("#sidebar").classList.remove("open");
  if (page === "products") loadProducts();
  if (page === "orders") loadOrders();
}

function displayProduct(product) {
  const quantity = Number(product.quantity);
  const status = quantity === 0 ? "Out of stock" : quantity <= 10 ? "Low stock" : "In stock";
  const statusClass = quantity === 0 ? "cancelled" : quantity <= 10 ? "pending" : "paid";
  return `<tr>
    <td><span class="product-table-cell"><span class="product-thumb thumb-blue"><i class="fa-solid fa-box"></i></span><strong>${escapeHtml(product.name)}</strong></span></td>
    <td>${escapeHtml(product.sku)}</td>
    <td>${escapeHtml(product.description || "—")}</td>
    <td class="amount">${money(product.price)}</td>
    <td>${quantity}</td>
    <td><span class="status ${statusClass}">${status}</span></td>
  </tr>`;
}

async function loadProducts() {
  const body = $("#productsBody");
  body.innerHTML = '<tr><td colspan="6" class="empty-cell">Loading products…</td></tr>';
  const params = new URLSearchParams({ page: String(productPage), limit: String(pageSize) });
  const search = $("#productSearch").value.trim();
  const stockFilter = $("#stockFilter").value;
  if (search) params.set("search", search);
  if (stockFilter === "low") params.set("maxQuantity", "10");
  if (stockFilter === "in") params.set("minQuantity", "11");

  try {
    const result = await request(`/products?${params}`);
    products = result.data;
    productPageCount = result.pagination.totalPages;
    body.innerHTML = products.map(displayProduct).join("")
      || '<tr><td colspan="6" class="empty-cell">No products match your search.</td></tr>';
    $("#productsPageInfo").textContent =
      `Page ${result.pagination.currentPage} of ${result.pagination.totalPages} · ${result.pagination.totalProducts} products`;
    $("#productsPrev").disabled = !result.pagination.hasPreviousPage;
    $("#productsNext").disabled = !result.pagination.hasNextPage;
  } catch (error) {
    body.innerHTML = `<tr><td colspan="6" class="empty-cell">${escapeHtml(error.message)}</td></tr>`;
    $("#productsPageInfo").textContent = "Products could not be loaded.";
    toast(error.message);
  }
}

function orderValue(order) {
  return order.items.reduce((total, item) =>
    total + Number(item.unitPrice) * Number(item.quantity), 0);
}

function displayOrder(order) {
  const itemCount = order.items.reduce((total, item) => total + Number(item.quantity), 0);
  return `<tr>
    <td class="order-id">${escapeHtml(order.id)}</td>
    <td>${new Date(order.createdAt).toLocaleString()}</td>
    <td>${itemCount}</td>
    <td class="amount">${money(orderValue(order))}</td>
  </tr>`;
}

async function loadOrders() {
  const body = $("#ordersBody");
  body.innerHTML = '<tr><td colspan="4" class="empty-cell">Loading orders…</td></tr>';
  const params = new URLSearchParams({ page: String(orderPage), limit: String(pageSize) });
  try {
    const result = await request(`/orders?${params}`);
    orders = result.data;
    orderPageCount = result.pagination.totalPages;
    const term = $("#orderSearch").value.trim().toLowerCase();
    const visibleOrders = orders.filter(order => order.id.toLowerCase().includes(term));
    body.innerHTML = visibleOrders.map(displayOrder).join("")
      || '<tr><td colspan="4" class="empty-cell">No orders on this page match your search.</td></tr>';
    $("#ordersPageInfo").textContent =
      `Page ${result.pagination.currentPage} of ${result.pagination.totalPages} · ${result.pagination.totalOrders} orders`;
    $("#ordersPrev").disabled = !result.pagination.hasPreviousPage;
    $("#ordersNext").disabled = !result.pagination.hasNextPage;
  } catch (error) {
    body.innerHTML = `<tr><td colspan="4" class="empty-cell">${escapeHtml(error.message)}</td></tr>`;
    $("#ordersPageInfo").textContent = "Orders could not be loaded.";
    toast(error.message);
  }
}

async function loadDashboard() {
  try {
    const [productResult, orderResult] = await Promise.all([
      request("/products?page=1&limit=100"),
      request("/orders?page=1&limit=5")
    ]);
    const loadedProducts = productResult.data;
    const lowStock = loadedProducts.filter(product => Number(product.quantity) <= 10);
    const units = loadedProducts.reduce((total, product) => total + Number(product.quantity), 0);

    $("#statProducts").textContent = productResult.pagination.totalProducts.toLocaleString();
    $("#statOrders").textContent = orderResult.pagination.totalOrders.toLocaleString();
    $("#statUnits").textContent = units.toLocaleString();
    $("#statUnitsFoot").textContent = `Across ${loadedProducts.length} loaded products`;
    $("#statLowStock").textContent = lowStock.length.toLocaleString();
    $("#snapshotUnits").textContent = units.toLocaleString();
    $("#snapshotProducts").textContent = loadedProducts.length.toLocaleString();
    $("#snapshotNote").textContent = loadedProducts.length < productResult.pagination.totalProducts
      ? "Stock total covers the first 100 products."
      : "Stock total covers all products.";
    $("#lowStockCount").textContent = `${lowStock.length} alerts`;
    $("#lowStockList").innerHTML = lowStock.slice(0, 5).map(product => `
      <div class="stock-alert">
        <span class="product-thumb thumb-orange"><i class="fa-solid fa-box"></i></span>
        <div class="stock-product"><strong>${escapeHtml(product.name)}</strong><small>SKU: ${escapeHtml(product.sku)}</small></div>
        <div class="stock-level"><strong>${Number(product.quantity)} left</strong><small>Low stock</small></div>
      </div>`).join("") || '<p class="page-subtitle">No low-stock products in the loaded set.</p>';

    const recent = orderResult.data;
    $("#recentOrdersBody").innerHTML = recent.map(order => `
      <tr><td class="order-id">${escapeHtml(order.id)}</td>
      <td>${new Date(order.createdAt).toLocaleDateString()}</td>
      <td>${order.items.reduce((total, item) => total + Number(item.quantity), 0)}</td>
      <td class="amount">${money(orderValue(order))}</td></tr>`).join("")
      || '<tr><td colspan="4" class="empty-cell">No orders yet.</td></tr>';
    $("#orderSummary").textContent = orderResult.pagination.totalOrders
      ? `${orderResult.pagination.totalOrders} order${orderResult.pagination.totalOrders === 1 ? "" : "s"} recorded. Customer and payment status are not part of the current API.`
      : "No orders have been recorded yet.";
  } catch (error) {
    $("#snapshotNote").textContent = error.message;
    toast(error.message);
  }
}

function openModal() {
  $("#productModal").classList.add("visible");
  $("#productModal").setAttribute("aria-hidden", "false");
}

function closeModal() {
  $("#productModal").classList.remove("visible");
  $("#productModal").setAttribute("aria-hidden", "true");
}

function showApiUnavailable(action) {
  toast(`${action} is not available yet: the backend does not have that endpoint.`);
}

$$("[data-page]").forEach(element => element.addEventListener("click", () => showPage(element.dataset.page)));
$("#mobileMenu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
$("#todayDate").textContent = new Intl.DateTimeFormat("en-UG", {
  month: "short", day: "numeric", year: "numeric"
}).format(new Date());

$("#authSwitch").addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));
$("#authForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  const endpoint = authMode === "register" ? "/auth/register" : "/auth/login";
  $("#authError").hidden = true;
  $("#authSubmit").disabled = true;
  try {
    const result = await request(endpoint, { method: "POST", body: JSON.stringify(data) });
    sessionStorage.setItem(tokenKey, result.token);
    setAuthenticated(result.user);
    form.reset();
    productPage = 1;
    orderPage = 1;
    await Promise.all([loadProducts(), loadOrders(), loadDashboard()]);
  } catch (error) {
    $("#authError").textContent = error.message;
    $("#authError").hidden = false;
  } finally {
    $("#authSubmit").disabled = false;
  }
});

$("#productSearch").addEventListener("input", () => {
  window.clearTimeout(productSearchTimer);
  productSearchTimer = window.setTimeout(() => {
    productPage = 1;
    loadProducts();
  }, 250);
});
$("#stockFilter").addEventListener("change", () => {
  productPage = 1;
  loadProducts();
});
$("#productsPrev").addEventListener("click", () => {
  if (productPage > 1) {
    productPage--;
    loadProducts();
  }
});
$("#productsNext").addEventListener("click", () => {
  if (productPage < productPageCount) {
    productPage++;
    loadProducts();
  }
});
$("#orderSearch").addEventListener("input", loadOrders);
$("#ordersPrev").addEventListener("click", () => {
  if (orderPage > 1) {
    orderPage--;
    loadOrders();
  }
});
$("#ordersNext").addEventListener("click", () => {
  if (orderPage < orderPageCount) {
    orderPage++;
    loadOrders();
  }
});

const modal = $("#productModal");
$("#addProduct").addEventListener("click", openModal);
$$("[data-close-modal]").forEach(button => button.addEventListener("click", closeModal));
modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});
$("#productForm").addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  data.price = Number(data.price);
  data.quantity = Number(data.quantity);
  if (!data.description) delete data.description;
  try {
    await request("/products", { method: "POST", body: JSON.stringify(data) });
    event.currentTarget.reset();
    closeModal();
    await Promise.all([loadProducts(), loadDashboard()]);
    toast("Product added.");
  } catch (error) {
    if (error.status === 404 || error.status === 405) {
      showApiUnavailable("Adding products");
    } else {
      toast(error.message);
    }
  }
});

$("#newOrder").addEventListener("click", () => showApiUnavailable("Creating orders"));
$("#newOrder2").addEventListener("click", () => showApiUnavailable("Creating orders"));
$("#exportReport").addEventListener("click", async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const firstPage = await request("/products?page=1&limit=100");
    let rows = firstPage.data;
    for (let page = 2; page <= firstPage.pagination.totalPages; page++) {
      const result = await request(`/products?page=${page}&limit=100`);
      rows = rows.concat(result.data);
    }
    const csvRows = [
      ["Name", "SKU", "Description", "Price", "Quantity"],
      ...rows.map(product => [
        product.name, product.sku, product.description || "", product.price, product.quantity
      ])
    ];
    const csv = csvRows.map(row =>
      row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(",")
    ).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "stockflow-products.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast("Product report exported.");
  } catch (error) {
    toast(error.message);
  } finally {
    button.disabled = false;
  }
});

$("#globalSearch").addEventListener("keydown", event => {
  if (event.key !== "Enter") return;
  const query = event.currentTarget.value.trim();
  if (!query) return;
  showPage("products");
  $("#productSearch").value = query;
  productPage = 1;
  loadProducts();
});
$("#helpLink").addEventListener("click", event => {
  event.preventDefault();
  toast("Support information is not configured yet.");
});
$("#profileButton").addEventListener("click", showAuth);
$$(".notification-button").forEach(button =>
  button.addEventListener("click", () => toast("Notifications are not available in the current API.")));

const storedToken = sessionStorage.getItem(tokenKey);
if (storedToken) {
  try {
    setAuthenticated(JSON.parse(sessionStorage.getItem(userKey) || "{}"));
    Promise.all([loadProducts(), loadOrders(), loadDashboard()]);
  } catch {
    showAuth();
  }
} else {
  showAuth();
}

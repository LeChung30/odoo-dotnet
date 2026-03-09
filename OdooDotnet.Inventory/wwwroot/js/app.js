const state = {
  lang: localStorage.getItem("lang") || "vi",
  token: localStorage.getItem("token") || "",
  user: JSON.parse(localStorage.getItem("user") || "null"),
  locale: {},
  products: [],
  warehouses: [],
  users: [],
  stocks: [],
  ledger: [],
  view: JSON.parse(localStorage.getItem("view-mode") || '{"product":"list","warehouse":"list","user":"list"}'),
  ui: {
    search: "",
    quickFilter: "all"
  }
};

const tabs = ["products", "warehouses", "transactions", "stocks", "ledger", "users", "system"];
let activeTab = "products";
let dragStage = null;
const messageTimers = {};
const API_BASE = (window.APP_CONFIG?.apiBase || "/api").replace(/\/$/, "");

const tabIcons = {
  products: "bi-box2",
  warehouses: "bi-buildings",
  transactions: "bi-kanban-fill",
  stocks: "bi-stack",
  ledger: "bi-journal-text",
  users: "bi-people-fill",
  system: "bi-gear-fill"
};

const q = (id) => document.getElementById(id);
const t = (key) => state.locale[key] || key;
const isAdmin = () => state.user?.role === 2 || state.user?.role === "Admin";
const isLoggedIn = () => !!state.token;

function stageLabel(stage) {
  const m = { 1: t("stage.backlog"), 2: t("stage.inProgress"), 3: t("stage.review"), 4: t("stage.done") };
  return m[stage] || stage;
}

function txLabel(type) {
  return type === 1 ? t("tx.import") : t("tx.export");
}

function authHeaders() {
  return state.token ? { Authorization: `Bearer ${state.token}` } : {};
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function keywordOf(value) {
  return String(value ?? "").toLowerCase().trim();
}

function includesKeyword(values, keyword) {
  if (!keyword) return true;
  return values.some((value) => keywordOf(value).includes(keyword));
}

function isSameDateUtc(dateValue, referenceDate) {
  const date = new Date(dateValue);
  return date.toDateString() === referenceDate.toDateString();
}

function getFilteredLedger() {
  const search = keywordOf(state.ui.search);
  const quickFilter = state.ui.quickFilter;
  const today = new Date();

  return state.ledger.filter((tx) => {
    const matchSearch = includesKeyword(
      [
        tx.id,
        tx.referenceNo,
        tx.note,
        tx.productSku,
        tx.productName,
        tx.warehouseCode,
        tx.quantity,
        tx.unitPrice,
        stageLabel(tx.stage),
        txLabel(tx.transactionType)
      ],
      search
    );

    if (!matchSearch) return false;
    if (quickFilter === "imports") return tx.transactionType === 1;
    if (quickFilter === "exports") return tx.transactionType === 2;
    if (quickFilter === "review") return tx.stage === 3;
    if (quickFilter === "today") return isSameDateUtc(tx.transactionDateUtc, today);
    return true;
  });
}

function getFilteredStocks() {
  const search = keywordOf(state.ui.search);
  return state.stocks.filter((row) => includesKeyword([row.productSku, row.productName, row.warehouseCode, row.warehouseName, row.quantity], search));
}

function extractErrorLog(err) {
  if (!err) return "Unknown error";
  if (typeof err === "string") return err;
  return `${err.message || "Unknown error"}${err.stack ? `\n${err.stack}` : ""}`;
}

function clearMessage(target = "message") {
  const el = q(target);
  if (!el) return;
  el.className = "message alert d-none";
  el.innerHTML = "";
  delete el.dataset.log;
  if (messageTimers[target]) {
    clearTimeout(messageTimers[target]);
    delete messageTimers[target];
  }
}

function resolveApiUrl(url) {
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/api/")) return `${API_BASE}${url.substring(4)}`;
  if (url.startsWith("/")) return `${API_BASE}${url}`;
  return `${API_BASE}/${url}`;
}

async function api(url, options = {}) {
  const headers = { ...(options.headers || {}), ...authHeaders() };
  const endpoint = resolveApiUrl(url);
  const res = await fetch(endpoint, { ...options, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

async function loadLocale() {
  const res = await fetch(`/locales/${state.lang}.json`);
  state.locale = await res.json();
  localStorage.setItem("lang", state.lang);
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.getAttribute("data-i18n"))));
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
  });
}

function setMessage(msg, err = false, target = "message", logText = "") {
  if (err) {
    const errorLog = extractErrorLog(logText || msg);
    window.BaseWidgets?.showInlineAlert(target, msg || t("msg.failed"), "danger", errorLog, 0);
    return;
  }

  clearMessage(target);
  window.BaseWidgets?.showToast(msg || t("msg.saved"), "success");
}

function setLoggedIn(flag) {
  q("loginCard").classList.toggle("hidden", flag);
  q("appShell").classList.toggle("hidden", !flag);
  q("tabs").classList.toggle("hidden", !flag);
  q("logoutBtn").classList.toggle("hidden", !flag);
  q("workspaceBar")?.classList.toggle("hidden", !flag);
}

function renderTabs() {
  const visible = tabs.filter((x) => isAdmin() || (x !== "users" && x !== "system"));
  q("tabs").innerHTML = visible
    .map((x) => `<button type='button' data-tab='${x}' class='nav-link ${x === activeTab ? "active" : ""}'><i class='bi ${tabIcons[x] || "bi-circle"} me-1'></i>${t(`tab.${x}`)}</button>`)
    .join("");

  q("quickCreateBtn")?.classList.toggle("hidden", !isAdmin());

  q("tabs").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      renderTabs();
      applyTabVisibility();
    });
  });
}

function applyTabVisibility() {
  document.querySelectorAll(".tab-panel").forEach((el) => {
    const tab = el.dataset.tab;
    if (tab === "users" || tab === "system") {
      el.classList.toggle("hidden", !isAdmin() || tab !== activeTab);
    } else {
      el.classList.toggle("hidden", tab !== activeTab);
    }
  });
}

function switchView(entity, mode) {
  state.view[entity] = mode;
  localStorage.setItem("view-mode", JSON.stringify(state.view));

  const list = q(`${entity}ListView`);
  const card = q(`${entity}CardView`);
  if (list && card) {
    list.classList.toggle("hidden", mode !== "list");
    card.classList.toggle("hidden", mode !== "card");
  }

  document.querySelectorAll(`.view-switch[data-entity='${entity}'] button`).forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.viewType === mode);
  });
}

function renderProducts() {
  const keyword = keywordOf(state.ui.search);
  const visibleProducts = state.products.filter((x) => includesKeyword([x.id, x.sku, x.name, x.unit], keyword));

  q("productsTable").innerHTML = visibleProducts
    .map((x) => `<tr><td>${x.id}</td><td>${escapeHtml(x.sku)}</td><td>${escapeHtml(x.name)}</td><td>${escapeHtml(x.unit)}</td><td>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-product='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-product='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</td></tr>`)
    .join("");

  q("productCardView").innerHTML = visibleProducts
    .map((x) => `<article class='entity-card'><div class='title'>${escapeHtml(x.sku)}</div><div>${escapeHtml(x.name)}</div><div class='meta'>${escapeHtml(x.unit)}</div>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-product='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-product='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</article>`)
    .join("");

  const options = `<option value="">-- ${t("field.product")} --</option>` + state.products.map((x) => `<option value='${x.id}'>${x.sku} - ${x.name}</option>`).join("");
  q("transactionProduct").innerHTML = options;
  q("ledgerProductFilter").innerHTML = options;
}

function renderWarehouses() {
  const keyword = keywordOf(state.ui.search);
  const visibleWarehouses = state.warehouses.filter((x) => includesKeyword([x.id, x.code, x.name], keyword));

  q("warehousesTable").innerHTML = visibleWarehouses
    .map((x) => `<tr><td>${x.id}</td><td>${escapeHtml(x.code)}</td><td>${escapeHtml(x.name)}</td><td>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-warehouse='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-warehouse='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</td></tr>`)
    .join("");

  q("warehouseCardView").innerHTML = visibleWarehouses
    .map((x) => `<article class='entity-card'><div class='title'>${escapeHtml(x.code)}</div><div>${escapeHtml(x.name)}</div>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-warehouse='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-warehouse='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</article>`)
    .join("");

  const options = `<option value="">-- ${t("field.warehouse")} --</option>` + state.warehouses.map((x) => `<option value='${x.id}'>${x.code} - ${x.name}</option>`).join("");
  q("transactionWarehouse").innerHTML = options;
  q("ledgerWarehouseFilter").innerHTML = options;
}

function renderUsers() {
  const keyword = keywordOf(state.ui.search);
  const visibleUsers = state.users.filter((x) => includesKeyword([x.id, x.username, x.displayName, x.role === 2 ? t("role.admin") : t("role.user")], keyword));

  q("usersTable").innerHTML = visibleUsers
    .map((x) => `<tr><td>${x.id}</td><td>${escapeHtml(x.username)}</td><td>${escapeHtml(x.displayName)}</td><td>${x.role === 2 ? t("role.admin") : t("role.user")}</td><td>${x.isActive ? t("status.active") : t("status.inactive")}</td><td><div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-user='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-warning' data-link-user='${x.id}' title='Reset password'><i class='bi bi-link-45deg'></i></button><button class='btn btn-sm btn-outline-danger' data-del-user='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div></td></tr>`)
    .join("");

  q("userCardView").innerHTML = visibleUsers
    .map((x) => `<article class='entity-card'><div class='title'>${escapeHtml(x.username)}</div><div>${escapeHtml(x.displayName)}</div><div class='meta'>${x.role === 2 ? t("role.admin") : t("role.user")} - ${x.isActive ? t("status.active") : t("status.inactive")}</div><div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-user='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-warning' data-link-user='${x.id}' title='Reset password'><i class='bi bi-link-45deg'></i></button><button class='btn btn-sm btn-outline-danger' data-del-user='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div></article>`)
    .join("");
}

function buildTicket(tx) {
  return `<div class='ticket ${tx.stage === 4 ? "done" : ""}' draggable='${isLoggedIn()}' data-ticket='${tx.id}'><strong>${escapeHtml(tx.referenceNo || `TX-${tx.id}`)}</strong><div>${escapeHtml(tx.productSku)} / ${escapeHtml(tx.warehouseCode)}</div><div class='meta'>${txLabel(tx.transactionType)} - ${tx.quantity}</div><div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-tx='${tx.id}' title='Update'><i class='bi bi-pencil-square'></i></button>${isAdmin() ? `<button class='btn btn-sm btn-outline-danger' data-del-tx='${tx.id}' title='Delete'><i class='bi bi-trash3'></i></button>` : ""}</div></div>`;
}

function renderKanban() {
  const visibleLedger = getFilteredLedger();
  [1, 2, 3, 4].forEach((stage) => {
    q(`stage-${stage}`).innerHTML = visibleLedger.filter((x) => x.stage === stage).map(buildTicket).join("");
  });
}

function renderLedgerTable() {
  q("ledgerTable").innerHTML = getFilteredLedger()
    .map((x) => `<tr><td>${x.id}</td><td>${new Date(x.transactionDateUtc).toLocaleString()}</td><td>${escapeHtml(x.productSku)}</td><td>${escapeHtml(x.productName)}</td><td>${escapeHtml(x.warehouseCode)}</td><td>${txLabel(x.transactionType)}</td><td>${stageLabel(x.stage)}</td><td>${x.quantity}</td><td>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-tx='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-tx='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</td></tr>`)
    .join("");
}

function renderStocks() {
  const rows = getFilteredStocks();
  q("stocksTable").innerHTML = rows
    .map((x) => `<tr><td>${escapeHtml(x.productSku)} - ${escapeHtml(x.productName)}</td><td>${escapeHtml(x.warehouseCode)} - ${escapeHtml(x.warehouseName)}</td><td>${x.quantity}</td></tr>`)
    .join("");
}

function updateDashboard() {
  q("kpiProducts").textContent = state.products.length;
  q("kpiWarehouses").textContent = state.warehouses.length;
  q("kpiUsers").textContent = isAdmin() ? state.users.length : "-";

  const totalStock = state.stocks.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
  q("kpiStock").textContent = totalStock.toLocaleString();

  const today = new Date();
  const todayTx = state.ledger.filter((x) => isSameDateUtc(x.transactionDateUtc, today));
  q("kpiTxToday").textContent = todayTx.length;

  const todayValue = todayTx.reduce((sum, tx) => sum + Number(tx.quantity || 0) * Number(tx.unitPrice || 0), 0);
  q("kpiValueToday").textContent = todayValue.toLocaleString();
}

async function loadLedger() {
  const params = new URLSearchParams();
  if (q("ledgerProductFilter").value) params.append("productId", q("ledgerProductFilter").value);
  if (q("ledgerWarehouseFilter").value) params.append("warehouseId", q("ledgerWarehouseFilter").value);
  if (q("ledgerFrom").value) params.append("fromUtc", `${q("ledgerFrom").value}T00:00:00Z`);
  if (q("ledgerTo").value) params.append("toUtc", `${q("ledgerTo").value}T23:59:59Z`);
  state.ledger = await api(`/api/inventory/ledger?${params.toString()}`);
  renderKanban();
  renderLedgerTable();
  updateDashboard();
}

async function loadStocks() {
  state.stocks = await api("/api/inventory/stocks");
  renderStocks();
}

async function loadData() {
  [state.products, state.warehouses] = await Promise.all([api("/api/products"), api("/api/warehouses")]);
  renderProducts();
  renderWarehouses();
  await loadStocks();
  await loadLedger();
  if (isAdmin()) {
    state.users = await api("/api/users");
    renderUsers();
    const pref = await api("/api/system/sql-preference");
    q("sqlPreference").innerHTML = pref.availableEngines.map((x) => `<option value='${x}'>${x}</option>`).join("");
    q("sqlPreference").value = pref.preferredEngine;
  }

  switchView("product", state.view.product || "list");
  switchView("warehouse", state.view.warehouse || "list");
  switchView("user", state.view.user || "list");
  updateDashboard();
}

function hideEditors() {
  ["productEditor", "warehouseEditor", "transactionEditor", "userEditor"].forEach((id) => q(id)?.classList.add("hidden"));
}

function resetForms() {
  ["productId", "warehouseId", "transactionId", "userId"].forEach((id) => (q(id).value = ""));
  q("productUnit").value = "pcs";
  q("transactionStage").value = "1";
  q("userUsername").disabled = false;
}

function fireDoneEffect() {
  const canvas = q("fxCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = innerWidth;
  canvas.height = innerHeight;

  const particles = Array.from({ length: 60 }, () => ({
    x: innerWidth * 0.62,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 8,
    vy: Math.random() * -7 - 2,
    life: 85,
    color: ["#16a34a", "#0284c7", "#f59e0b", "#ef4444"][Math.floor(Math.random() * 4)]
  }));

  let frame = 0;
  const tick = () => {
    frame += 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.life -= 1;
      ctx.globalAlpha = Math.max(p.life / 85, 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 5, 5);
    });
    ctx.globalAlpha = 1;
    if (frame < 95) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  tick();
}

function wireViewSwitches() {
  document.querySelectorAll(".view-switch").forEach((container) => {
    const entity = container.dataset.entity;
    container.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => switchView(entity, btn.dataset.viewType));
    });
  });
}

function refreshActiveTabView() {
  renderProducts();
  renderWarehouses();
  renderStocks();
  renderKanban();
  renderLedgerTable();
  if (isAdmin()) {
    renderUsers();
  }
}

function wireGlobalControls() {
  q("globalSearchInput")?.addEventListener("input", (e) => {
    state.ui.search = e.target.value || "";
    refreshActiveTabView();
  });

  q("quickFilters")?.addEventListener("click", (e) => {
    const button = e.target.closest("button[data-quick-filter]");
    if (!button) return;

    state.ui.quickFilter = button.dataset.quickFilter;
    q("quickFilters").querySelectorAll("button").forEach((btn) => btn.classList.toggle("active", btn.dataset.quickFilter === state.ui.quickFilter));
    refreshActiveTabView();
  });

  q("quickCreateBtn")?.addEventListener("click", () => {
    if (!isAdmin()) return;
    hideEditors();
    resetForms();
    if (activeTab === "products") q("productEditor")?.classList.remove("hidden");
    if (activeTab === "warehouses") q("warehouseEditor")?.classList.remove("hidden");
    if (activeTab === "transactions" || activeTab === "ledger" || activeTab === "stocks") {
      activeTab = "transactions";
      renderTabs();
      applyTabVisibility();
      q("transactionEditor")?.classList.remove("hidden");
    }
    if (activeTab === "users") q("userEditor")?.classList.remove("hidden");
  });

  q("quickRefreshBtn")?.addEventListener("click", async () => {
    if (!isLoggedIn()) return;
    await loadData();
    setMessage(t("actions.refresh"));
  });
}

function wireKanban() {
  document.querySelectorAll(".kanban-drop").forEach((drop) => {
    drop.addEventListener("dragover", (e) => {
      if (!isLoggedIn()) return;
      e.preventDefault();
      dragStage = Number(drop.id.replace("stage-", ""));
      drop.classList.add("drag-over");
    });

    drop.addEventListener("dragleave", () => drop.classList.remove("drag-over"));

    drop.addEventListener("drop", async (e) => {
      if (!isLoggedIn()) return;
      e.preventDefault();
      drop.classList.remove("drag-over");
      const txId = Number(e.dataTransfer.getData("text/plain"));
      if (!txId || !dragStage) return;
      try {
        await api(`/api/inventory/transactions/${txId}/stage`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stage: dragStage })
        });
        if (dragStage === 4) fireDoneEffect();
        await loadLedger();
      } catch (err) {
        setMessage(err.message || t("msg.failed"), true, "message", err);
      }
    });
  });

  document.body.addEventListener("dragstart", (e) => {
    const ticket = e.target.closest(".ticket");
    if (!ticket || !isLoggedIn()) return;
    e.dataTransfer.setData("text/plain", ticket.dataset.ticket);
  });
}

function wireAuth() {
  q("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const login = await api("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: q("loginUsername").value, password: q("loginPassword").value })
      });
      state.token = login.accessToken;
      state.user = { username: login.username, displayName: login.displayName, role: login.role };
      localStorage.setItem("token", state.token);
      localStorage.setItem("user", JSON.stringify(state.user));
      setLoggedIn(true);
      renderTabs();
      applyTabVisibility();
      await loadData();
      setMessage(t("msg.loginOk"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("logoutBtn").addEventListener("click", () => {
    state.token = "";
    state.user = null;
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setLoggedIn(false);
    q("tabs").classList.add("hidden");
    setMessage(t("msg.logoutOk"));
  });
}

function wireModuleButtons() {
  q("addProductBtn").addEventListener("click", () => {
    if (!isAdmin()) return;
    resetForms();
    hideEditors();
    q("productEditor").classList.remove("hidden");
  });

  q("addWarehouseBtn").addEventListener("click", () => {
    if (!isAdmin()) return;
    resetForms();
    hideEditors();
    q("warehouseEditor").classList.remove("hidden");
  });

  q("addTxBtn").addEventListener("click", () => {
    if (!isAdmin()) return;
    resetForms();
    hideEditors();
    q("transactionEditor").classList.remove("hidden");
  });

  q("addUserBtn").addEventListener("click", () => {
    if (!isAdmin()) return;
    resetForms();
    hideEditors();
    q("userEditor").classList.remove("hidden");
  });
}

function wireForms() {
  q("productForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const id = q("productId").value;
    const payload = { sku: q("productSku").value.trim(), name: q("productName").value.trim(), unit: q("productUnit").value.trim() || "pcs" };
    try {
      await api(id ? `/api/products/${id}` : "/api/products", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      hideEditors();
      resetForms();
      await loadData();
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("warehouseForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const id = q("warehouseId").value;
    const payload = { code: q("warehouseCode").value.trim(), name: q("warehouseName").value.trim() };
    try {
      await api(id ? `/api/warehouses/${id}` : "/api/warehouses", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      hideEditors();
      resetForms();
      await loadData();
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("transactionForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const id = q("transactionId").value;
    const payload = {
      productId: Number(q("transactionProduct").value),
      warehouseId: Number(q("transactionWarehouse").value),
      transactionType: Number(q("transactionType").value),
      quantity: Number(q("transactionQty").value),
      unitPrice: Number(q("transactionPrice").value || 0),
      referenceNo: q("transactionRef").value || null,
      note: q("transactionNote").value || null,
      stage: Number(q("transactionStage").value),
      transactionDateUtc: new Date().toISOString()
    };
    try {
      await api(id ? `/api/inventory/transactions/${id}` : "/api/inventory/transactions", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      hideEditors();
      resetForms();
      await loadData();
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("userForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const id = q("userId").value;
    try {
      if (id) {
        await api(`/api/users/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: q("userDisplayName").value.trim(),
            role: q("userRole").value === "Admin" ? 2 : 1,
            isActive: q("userActive").value === "true"
          })
        });
      } else {
        await api("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: q("userUsername").value.trim(),
            displayName: q("userDisplayName").value.trim(),
            password: q("userPassword").value,
            role: q("userRole").value === "Admin" ? 2 : 1
          })
        });
      }
      hideEditors();
      resetForms();
      await loadData();
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("ledgerFilterBtn").addEventListener("click", loadLedger);

  q("sqlForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    try {
      await api("/api/system/sql-preference", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preferredEngine: q("sqlPreference").value }) });
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });
}

function wireActions() {
  document.body.addEventListener("click", async (e) => {
    const tEl = e.target.closest("button,[data-copy-log-target],a") || e.target;

    if (tEl.dataset.copyLogTarget) {
      const container = q(tEl.dataset.copyLogTarget);
      const logText = container?.dataset.log || container?.innerText || "";
      try {
        await navigator.clipboard.writeText(logText);
        window.BaseWidgets?.showToast("Copied error log", "success");
      } catch (copyErr) {
        setMessage(copyErr.message || "Copy failed", true, "message", copyErr);
      }
      return;
    }

    try {
      if (tEl.dataset.editProduct) {
        const x = state.products.find((v) => v.id === Number(tEl.dataset.editProduct));
        q("productId").value = x.id; q("productSku").value = x.sku; q("productName").value = x.name; q("productUnit").value = x.unit;
        hideEditors(); q("productEditor").classList.remove("hidden");
      }
      if (tEl.dataset.delProduct) {
        await api(`/api/products/${tEl.dataset.delProduct}`, { method: "DELETE" });
        await loadData();
      }

      if (tEl.dataset.editWarehouse) {
        const x = state.warehouses.find((v) => v.id === Number(tEl.dataset.editWarehouse));
        q("warehouseId").value = x.id; q("warehouseCode").value = x.code; q("warehouseName").value = x.name;
        hideEditors(); q("warehouseEditor").classList.remove("hidden");
      }
      if (tEl.dataset.delWarehouse) {
        await api(`/api/warehouses/${tEl.dataset.delWarehouse}`, { method: "DELETE" });
        await loadData();
      }

      if (tEl.dataset.editTx) {
        const x = state.ledger.find((v) => v.id === Number(tEl.dataset.editTx));
        q("transactionId").value = x.id; q("transactionProduct").value = x.productId; q("transactionWarehouse").value = x.warehouseId;
        q("transactionType").value = x.transactionType; q("transactionQty").value = x.quantity; q("transactionPrice").value = x.unitPrice || 0;
        q("transactionRef").value = x.referenceNo || ""; q("transactionNote").value = x.note || ""; q("transactionStage").value = x.stage;
        activeTab = "transactions"; renderTabs(); applyTabVisibility(); hideEditors(); q("transactionEditor").classList.remove("hidden");
      }
      if (tEl.dataset.delTx) {
        await api(`/api/inventory/transactions/${tEl.dataset.delTx}`, { method: "DELETE" });
        await loadData();
      }

      if (tEl.dataset.editUser) {
        const x = state.users.find((v) => v.id === Number(tEl.dataset.editUser));
        q("userId").value = x.id; q("userUsername").value = x.username; q("userUsername").disabled = true;
        q("userDisplayName").value = x.displayName; q("userRole").value = x.role === 2 ? "Admin" : "User"; q("userActive").value = x.isActive ? "true" : "false";
        hideEditors(); q("userEditor").classList.remove("hidden");
      }
      if (tEl.dataset.linkUser) {
        const link = await api(`/api/users/${tEl.dataset.linkUser}/reset-link`, { method: "POST" });
        q("resetLinkInfo").innerHTML = `<a href='${link.url}' target='_blank'>${link.url}</a> (${new Date(link.expiresAtUtc).toLocaleTimeString()})`;
      }
      if (tEl.dataset.delUser) {
        await api(`/api/users/${tEl.dataset.delUser}`, { method: "DELETE" });
        await loadData();
      }
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });
}

function wireResetMode() {
  const token = new URLSearchParams(location.search).get("token");
  if (!token) return false;
  q("loginCard").classList.add("hidden");
  q("appShell").classList.add("hidden");
  q("tabs").classList.add("hidden");
  q("resetCard").classList.remove("hidden");

  q("resetForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pass = q("resetPassword").value;
    const c = q("resetPasswordConfirm").value;
    if (pass !== c) {
      setMessage(t("msg.passwordMismatch"), true, "resetMessage");
      return;
    }
    try {
      await api("/api/auth/reset-password-with-token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, newPassword: pass }) });
      setMessage(t("msg.resetOk"), false, "resetMessage");
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "resetMessage", err);
    }
  });
  return true;
}

async function bootstrap() {
  const apiBaseInfo = q("apiBaseInfo");
  if (apiBaseInfo) {
    apiBaseInfo.textContent = `API ${API_BASE}`;
  }

  q("langSelect").value = state.lang;
  q("langSelect").addEventListener("change", async (e) => {
    state.lang = e.target.value;
    await loadLocale();
    renderTabs();
    applyTabVisibility();
    renderProducts();
    renderWarehouses();
    renderStocks();
    if (isAdmin()) renderUsers();
    renderKanban();
    renderLedgerTable();
    updateDashboard();
  });

  await loadLocale();
  wireAuth();
  wireForms();
  wireActions();
  wireKanban();
  wireModuleButtons();
  wireViewSwitches();
  wireGlobalControls();

  if (wireResetMode()) return;

  if (state.token) {
    try {
      setLoggedIn(true);
      renderTabs();
      applyTabVisibility();
      await loadData();
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      state.token = "";
      state.user = null;
      setLoggedIn(false);
    }
  }
}

bootstrap();

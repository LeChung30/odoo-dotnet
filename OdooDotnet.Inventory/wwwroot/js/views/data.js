/* ── Data loading orchestration ── */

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

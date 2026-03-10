/* ── Layout: tabs, view switching, global controls ── */

function renderTabs() {
  const visible = tabs.filter((x) => isAdmin() || (x !== "users" && x !== "system"));
  q("tabs").innerHTML = visible
    .map((x) => `<button type='button' data-tab='${x}' class='nav-link ${x === activeTab ? "active" : ""}'><i class='bi ${tabIcons[x] || "bi-circle"}'></i><span class="nav-text">${t(`tab.${x}`)}</span></button>`)
    .join("");

  q("quickCreateBtn")?.classList.toggle("hidden", !isAdmin() || activeTab === "dashboard");

  // Update page title
  const pageTitle = q("pageTitle");
  if (pageTitle) pageTitle.textContent = t(`tab.${activeTab}`) || activeTab;

  q("tabs").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      renderTabs();
      applyTabVisibility();
    });
  });
}

function applyTabVisibility() {
  const isDashboard = activeTab === "dashboard";

  // Toggle dashboard KPIs and content toolbar
  document.querySelector(".dashboard-grid")?.classList.toggle("hidden", !isDashboard);
  document.querySelector(".content-toolbar")?.classList.toggle("hidden", isDashboard);

  document.querySelectorAll(".tab-panel").forEach((el) => {
    const tab = el.dataset.tab;
    const shouldShow = tab === "users" || tab === "system"
      ? isAdmin() && tab === activeTab
      : tab === activeTab;

    if (shouldShow) {
      if (el.classList.contains("hidden")) {
        el.classList.remove("hidden");
        el.classList.remove("tab-enter");
        void el.offsetWidth;
        el.classList.add("tab-enter");
      }
      return;
    }

    el.classList.remove("tab-enter");
    el.classList.add("hidden");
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
    if (activeTab === "products") openEditor("productEditor", "tab.products");
    if (activeTab === "warehouses") openEditor("warehouseEditor", "tab.warehouses");
    if (activeTab === "transactions" || activeTab === "ledger" || activeTab === "stocks") {
      activeTab = "transactions";
      renderTabs();
      applyTabVisibility();
      openEditor("transactionEditor", "tab.transactions");
    }
    if (activeTab === "users") openEditor("userEditor", "tab.users");
  });

  q("quickRefreshBtn")?.addEventListener("click", async () => {
    if (!isLoggedIn()) return;
    await loadData();
    setMessage(t("actions.refresh"));
  });
}

/* ── Application entry point ── */

async function initApp() {
  if (!state.token && CURRENT_ROUTE === "/" && !new URLSearchParams(location.search).get("token")) {
    location.replace("/login");
    return;
  }

  const apiBaseInfo = q("apiBaseInfo");
  if (apiBaseInfo) {
    apiBaseInfo.textContent = `API ${API_BASE}`;
  }

  // Wire all lang dropdown options
  const langNames = { vi: "Tiếng Việt", en: "English" };
  const syncLangUI = () => {
    document.querySelectorAll(".lang-current").forEach(el => el.textContent = langNames[state.lang] || state.lang);
    document.querySelectorAll(".lang-option").forEach(opt => {
      opt.classList.toggle("active", opt.dataset.lang === state.lang);
    });
  };
  syncLangUI();
  document.querySelectorAll(".lang-option").forEach(opt => {
    opt.addEventListener("click", async (e) => {
      e.preventDefault();
      state.lang = opt.dataset.lang;
      localStorage.setItem("lang", state.lang);
      syncLangUI();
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
  });

  await loadLocale();
  wireLayout();
  updateAccountPanel();
  wireAuth();
  wireForms();
  wireActions();
  wireKanban();
  wireViewSwitches();
  wireGlobalControls();

  if (wireResetMode()) return;

  if (state.token) {
    try {
      updateAccountPanel();
      setLoggedIn(true);
      renderTabs();
      applyTabVisibility();
      await loadData();
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      state.token = "";
      state.user = null;
      updateAccountPanel();
      setLoggedIn(false);
    }
  } else {
    updateAccountPanel();
    setLoggedIn(false);
  }
}

initApp();

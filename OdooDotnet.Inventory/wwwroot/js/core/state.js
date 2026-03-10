/* ── Shared application state & constants ── */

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

const tabs = ["dashboard", "products", "warehouses", "transactions", "stocks", "ledger", "users", "system"];
let activeTab = "dashboard";
let dragStage = null;
const messageTimers = {};
const modalRefs = {};
const API_BASE = (window.APP_CONFIG?.apiBase || "/api").replace(/\/$/, "");
const IS_DEBUG = Boolean(window.APP_CONFIG?.isDebug);
const CURRENT_ROUTE = String(window.APP_CONFIG?.currentRoute || window.location.pathname || "/");
let isResetMode = false;

const tabIcons = {
  dashboard: "bi-speedometer2",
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

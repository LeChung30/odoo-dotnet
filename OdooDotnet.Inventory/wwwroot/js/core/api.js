/* ── API wrapper & i18n ── */

function authHeaders() {
  return state.token ? { Authorization: `Bearer ${state.token}` } : {};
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

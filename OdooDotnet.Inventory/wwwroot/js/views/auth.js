/* ── Authentication: login, logout, password reset ── */

function wireAuth() {
  q("openLoginModalBtn")?.addEventListener("click", () => {
    showModal("loginCard", { backdrop: "static", keyboard: false });
  });

  q("loginBtn")?.addEventListener("click", () => {
    showModal("loginCard", { backdrop: "static", keyboard: false });
  });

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
      updateAccountPanel();
      setLoggedIn(true);
      renderTabs();
      applyTabVisibility();
      await loadData();
      setMessage(t("msg.loginOk"));
      if (location.pathname.toLowerCase() === "/login") {
        history.replaceState({}, "", "/");
      }
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "loginMessage", err);
    }
  });

  document.querySelectorAll("#logoutBtn, #logoutBtnInner").forEach(btn =>
    btn.addEventListener("click", doLogout)
  );
}

function doLogout() {
  state.token = "";
  state.user = null;
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  updateAccountPanel();
  setLoggedIn(false);
  q("tabs").classList.add("hidden");
  setMessage(t("msg.logoutOk"));
}

function wireResetMode() {
  const token = new URLSearchParams(location.search).get("token");
  if (!token) return false;
  isResetMode = true;
  hideModal("loginCard");
  q("appShell").classList.add("hidden");
  q("drawer")?.classList.add("hidden");
  q("tabs").classList.add("hidden");
  q("workspaceBar")?.classList.add("hidden");
  q("guestLanding")?.classList.add("hidden");
  q("loginBtn")?.classList.add("hidden");
  showModal("resetCard", { backdrop: "static", keyboard: false });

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

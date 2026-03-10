/* ── UI helpers: messages, modals, editors, effects ── */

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

function setMessage(msg, err = false, target = "message", logText = "") {
  // Inline alert targets (inside modals / specific areas)
  if (target !== "message") {
    if (err) {
      const errorLog = extractErrorLog(logText || msg);
      window.BaseWidgets?.showInlineAlert(target, IS_DEBUG ? msg || t("msg.failed") : t("msg.failed"), "danger", IS_DEBUG ? errorLog : "", 0);
      return;
    }
    clearMessage(target);
    window.BaseWidgets?.showInlineAlert(target, msg || t("msg.saved"), "success", "", 2200);
    return;
  }

  // Global error → dialog popup
  if (err) {
    const errorLog = extractErrorLog(logText || msg);
    window.BaseWidgets?.showErrorDialog({
      title: t("msg.failed"),
      message: IS_DEBUG ? msg || t("msg.failed") : t("msg.failed"),
      logText: IS_DEBUG ? errorLog : "",
      allowCopy: IS_DEBUG
    });
    return;
  }

  // Global success → toast
  clearMessage(target);
  window.BaseWidgets?.showToast(msg || t("msg.saved"), "success");
}

function getModal(id, config = {}) {
  const el = q(id);
  if (!el || !window.bootstrap?.Modal) return null;
  if (!modalRefs[id]) {
    modalRefs[id] = new window.bootstrap.Modal(el, config);
  }
  return modalRefs[id];
}

function showModal(id, config = {}) {
  const modal = getModal(id, config);
  modal?.show();
}

function hideModal(id) {
  const modal = getModal(id);
  modal?.hide();
}

function openEditor(editorId, titleKey) {
  hideEditors();
  const editor = q(editorId);
  if (!editor) return;
  editor.classList.remove("hidden");
  const titleEl = q("editorModalLabel");
  if (titleEl) {
    titleEl.textContent = t(titleKey);
  }
  showModal("editorModal", { backdrop: "static", keyboard: false });
}

function setLoggedIn(flag) {
  if (flag) {
    hideModal("loginCard");
    hideModal("resetCard");
  }

  q("guestLanding")?.classList.toggle("hidden", flag || isResetMode);
  q("workspaceShell")?.classList.toggle("hidden", !flag);
  q("appShell").classList.toggle("hidden", !flag);
  q("loginBtn")?.classList.toggle("hidden", flag || isResetMode);
  q("tabs").classList.toggle("hidden", !flag);
  q("logoutBtn").classList.toggle("hidden", !flag);
  q("workspaceBar")?.classList.toggle("hidden", !flag);
  q("mainTopbar")?.classList.toggle("hidden", flag);
}

function updateAccountPanel() {
  const displayName = state.user?.displayName || state.user?.username || "Guest";
  const roleName = state.user?.role === 2 || state.user?.role === "Admin" ? "Admin" : "User";
  q("accountName") && (q("accountName").textContent = displayName);
  q("accountInfo") && (q("accountInfo").textContent = state.user ? `${displayName} (${roleName})` : "Guest");
  // Sidebar user info
  const sidebarUser = q("sidebarUserInfo");
  if (sidebarUser && state.user) {
    sidebarUser.innerHTML = `<i class="bi bi-person-circle"></i> ${displayName}`;
  }
}

function hideEditors() {
  ["productEditor", "warehouseEditor", "transactionEditor", "userEditor"].forEach((id) => q(id)?.classList.add("hidden"));
  hideModal("editorModal");
}

function resetForms() {
  ["productId", "warehouseId", "transactionId", "userId"].forEach((id) => (q(id).value = ""));
  q("productUnit").value = "pcs";
  q("transactionStage").value = "1";
  q("transactionDate").value = "";
  q("warehouseCity").value = "";
  q("warehouseDistrict").innerHTML = "";
  q("warehouseAddress").value = "";
  q("userUsername").disabled = false;
}

function fireDoneEffect() {
  const canvas = q("fxCanvas");
  if (!canvas) return;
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

function wireLayout() {
  q("sidebarToggleBtn")?.addEventListener("click", () => {
    q("workspaceShell")?.classList.toggle("sidebar-collapsed");
  });
}

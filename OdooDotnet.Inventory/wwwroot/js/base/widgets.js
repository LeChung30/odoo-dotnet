window.BaseWidgets = (() => {
  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function normalizeErrorLog(err) {
    if (!err) return "Unknown error";
    if (typeof err === "string") return err;
    return `${err.message || "Unknown error"}${err.stack ? `\n${err.stack}` : ""}`;
  }

  function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast align-items-center text-bg-${type === "danger" ? "danger" : "success"} border-0`;
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.setAttribute("aria-atomic", "true");
    toast.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>`;

    container.appendChild(toast);
    const bsToast = new bootstrap.Toast(toast, { delay: 2200 });
    bsToast.show();
    toast.addEventListener("hidden.bs.toast", () => toast.remove());
  }

  function showInlineAlert(targetId, message, type = "success", logText = "", autoHideMs = 2600) {
    const el = document.getElementById(targetId);
    if (!el) return;

    el.className = `message alert alert-${type}`;
    el.classList.remove("d-none", "fade-away");

    if (type === "danger") {
      const safeMsg = escapeHtml(message || "Error");
      const log = normalizeErrorLog(logText || message);
      el.dataset.log = log;
      el.innerHTML = `<div class='d-flex align-items-center justify-content-between gap-2'><span>${safeMsg}</span><button type='button' class='btn btn-sm btn-outline-danger' data-copy-log-target='${targetId}'><i class='bi bi-clipboard me-1'></i>Copy log</button></div>`;
      return;
    }

    delete el.dataset.log;
    el.innerHTML = `<span>${escapeHtml(message)}</span>`;
    if (autoHideMs > 0) {
      window.setTimeout(() => {
        el.classList.add("fade-away");
        window.setTimeout(() => {
          el.className = "message alert d-none";
          el.innerHTML = "";
        }, 420);
      }, autoHideMs);
    }
  }

  return {
    normalizeErrorLog,
    showToast,
    showInlineAlert
  };
})();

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
    const ToastCtor = window.bootstrap?.Toast;
    if (!ToastCtor) {
      return;
    }

    const bsToast = new ToastCtor(toast, { delay: 2200 });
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

  function ensureErrorModal() {
    let modal = document.getElementById("errorDialog");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "errorDialog";
    modal.className = "modal fade";
    modal.tabIndex = -1;
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 id="errorDialogTitle" class="modal-title">Error</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <p id="errorDialogMessage" class="mb-2"></p>
            <textarea id="errorDialogLog" class="form-control d-none" rows="6" readonly></textarea>
          </div>
          <div class="modal-footer">
            <button id="errorDialogCopyBtn" type="button" class="btn btn-outline-secondary d-none">Copy log</button>
            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">OK</button>
          </div>
        </div>
      </div>`;

    document.body.appendChild(modal);
    return modal;
  }

  function showErrorDialog(options = {}) {
    const {
      title = "Error",
      message = "Operation failed",
      logText = "",
      allowCopy = false
    } = options;

    const modalEl = ensureErrorModal();
    const titleEl = document.getElementById("errorDialogTitle");
    const messageEl = document.getElementById("errorDialogMessage");
    const logEl = document.getElementById("errorDialogLog");
    const copyBtn = document.getElementById("errorDialogCopyBtn");

    if (!titleEl || !messageEl || !logEl || !copyBtn) return;

    titleEl.textContent = title;
    messageEl.textContent = message;

    const hasLog = allowCopy && !!String(logText || "").trim();
    logEl.value = hasLog ? String(logText) : "";
    logEl.classList.toggle("d-none", !hasLog);
    copyBtn.classList.toggle("d-none", !hasLog);

    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(logEl.value);
        showToast("Copied error log", "success");
      } catch (copyErr) {
        showToast(normalizeErrorLog(copyErr), "danger");
      }
    };

    const ModalCtor = window.bootstrap?.Modal;
    if (!ModalCtor) {
      return;
    }

    const instance = ModalCtor.getOrCreateInstance(modalEl);
    instance.show();
  }

  return {
    normalizeErrorLog,
    showToast,
    showInlineAlert,
    showErrorDialog
  };
})();

/* ── Delegated click actions for all entities ── */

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
        hideEditors(); openEditor("productEditor", "tab.products");
      }
      if (tEl.dataset.delProduct) {
        await api(`/api/products/${tEl.dataset.delProduct}`, { method: "DELETE" });
        await loadData();
      }

      if (tEl.dataset.editWarehouse) {
        const x = state.warehouses.find((v) => v.id === Number(tEl.dataset.editWarehouse));
        q("warehouseId").value = x.id; q("warehouseCode").value = x.code; q("warehouseName").value = x.name;
        if (x.city) { await populateCitySelect(); q("warehouseCity").value = x.city; await populateDistrictSelect(x.city); q("warehouseDistrict").value = x.district || ""; }
        q("warehouseAddress").value = x.address || "";
        hideEditors(); openEditor("warehouseEditor", "tab.warehouses");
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
        if (x.transactionDateUtc) { const d = new Date(x.transactionDateUtc); q("transactionDate").value = d.toISOString().slice(0, 16); }
        activeTab = "transactions"; renderTabs(); applyTabVisibility(); hideEditors(); openEditor("transactionEditor", "tab.transactions");
      }
      if (tEl.dataset.delTx) {
        await api(`/api/inventory/transactions/${tEl.dataset.delTx}`, { method: "DELETE" });
        await loadData();
      }

      if (tEl.dataset.editUser) {
        const x = state.users.find((v) => v.id === Number(tEl.dataset.editUser));
        q("userId").value = x.id; q("userUsername").value = x.username; q("userUsername").disabled = true;
        q("userDisplayName").value = x.displayName; q("userRole").value = x.role === 2 ? "Admin" : "User"; q("userActive").value = x.isActive ? "true" : "false";
        hideEditors(); openEditor("userEditor", "tab.users");
      }
      if (tEl.dataset.linkUser) {
        const link = await api(`/api/users/${tEl.dataset.linkUser}/reset-link`, { method: "POST" });
        q("resetLinkInfo").innerHTML = `<a href='${escapeHtml(link.url)}' target='_blank'>${escapeHtml(link.url)}</a> (${new Date(link.expiresAtUtc).toLocaleTimeString()})`;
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

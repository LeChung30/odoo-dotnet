/* ── Transactions: kanban, tickets, ledger table, drag-drop ── */

function buildTicket(tx) {
  return `<div class='ticket ${tx.stage === 4 ? "done" : ""}' draggable='${isLoggedIn()}' data-ticket='${tx.id}'><strong>${escapeHtml(tx.referenceNo || `TX-${tx.id}`)}</strong><div>${escapeHtml(tx.productSku)} / ${escapeHtml(tx.warehouseCode)}</div><div class='meta'>${txLabel(tx.transactionType)} - ${tx.quantity}</div><div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-tx='${tx.id}' title='Update'><i class='bi bi-pencil-square'></i></button>${isAdmin() ? `<button class='btn btn-sm btn-outline-danger' data-del-tx='${tx.id}' title='Delete'><i class='bi bi-trash3'></i></button>` : ""}</div></div>`;
}

function renderKanban() {
  const visibleLedger = getFilteredLedger();
  [1, 2, 3, 4].forEach((stage) => {
    q(`stage-${stage}`).innerHTML = visibleLedger.filter((x) => x.stage === stage).map(buildTicket).join("");
  });
}

function renderLedgerTable() {
  q("ledgerTable").innerHTML = getFilteredLedger()
    .map((x) => `<tr><td>${x.id}</td><td>${new Date(x.transactionDateUtc).toLocaleString()}</td><td>${escapeHtml(x.productSku)}</td><td>${escapeHtml(x.productName)}</td><td>${escapeHtml(x.warehouseCode)}</td><td>${txLabel(x.transactionType)}</td><td>${stageLabel(x.stage)}</td><td>${x.quantity}</td><td>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-tx='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-tx='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</td></tr>`)
    .join("");
}

function wireKanban() {
  const handleDrop = async (dropZone, e) => {
    if (!isLoggedIn()) return;
    e.preventDefault();
    dropZone.classList.remove("drag-over");
    const txId = Number(e.dataTransfer.getData("text/plain"));
    const stage = Number(dropZone.id.replace("stage-", ""));
    if (!txId || !stage) return;
    try {
      await api(`/api/inventory/transactions/${txId}/stage`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: stage })
      });
      if (stage === 4) fireDoneEffect();
      await loadLedger();
      // Animate only the moved ticket
      const movedTicket = document.querySelector(`.ticket[data-ticket="${txId}"]`);
      if (movedTicket && stage === 4) {
        movedTicket.classList.remove("done-animate");
        void movedTicket.offsetWidth;
        movedTicket.classList.add("done-animate");
      }
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  };

  document.querySelectorAll(".kanban-drop").forEach((drop) => {
    drop.addEventListener("dragover", (e) => {
      if (!isLoggedIn()) return;
      e.preventDefault();
      drop.classList.add("drag-over");
    });

    drop.addEventListener("dragleave", (e) => {
      if (!drop.contains(e.relatedTarget)) drop.classList.remove("drag-over");
    });

    drop.addEventListener("drop", (e) => handleDrop(drop, e));
  });

  // Allow drop on the entire kanban-col (including header)
  document.querySelectorAll(".kanban-col").forEach((col) => {
    const drop = col.querySelector(".kanban-drop");
    if (!drop) return;
    col.addEventListener("dragover", (e) => {
      if (!isLoggedIn()) return;
      e.preventDefault();
      drop.classList.add("drag-over");
    });
    col.addEventListener("dragleave", (e) => {
      if (!col.contains(e.relatedTarget)) drop.classList.remove("drag-over");
    });
    col.addEventListener("drop", (e) => handleDrop(drop, e));
  });

  document.body.addEventListener("dragstart", (e) => {
    const ticket = e.target.closest(".ticket");
    if (!ticket || !isLoggedIn()) return;
    e.dataTransfer.setData("text/plain", ticket.dataset.ticket);
  });
}

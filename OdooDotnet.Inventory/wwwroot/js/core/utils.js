/* ── Utility functions ── */

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function keywordOf(value) {
  return String(value ?? "").toLowerCase().trim();
}

function includesKeyword(values, keyword) {
  if (!keyword) return true;
  return values.some((value) => keywordOf(value).includes(keyword));
}

function isSameDateUtc(dateValue, referenceDate) {
  const date = new Date(dateValue);
  return date.toDateString() === referenceDate.toDateString();
}

function getFilteredLedger() {
  const search = keywordOf(state.ui.search);
  const quickFilter = state.ui.quickFilter;
  const today = new Date();

  return state.ledger.filter((tx) => {
    const matchSearch = includesKeyword(
      [
        tx.id,
        tx.referenceNo,
        tx.note,
        tx.productSku,
        tx.productName,
        tx.warehouseCode,
        tx.quantity,
        tx.unitPrice,
        stageLabel(tx.stage),
        txLabel(tx.transactionType)
      ],
      search
    );

    if (!matchSearch) return false;
    if (quickFilter === "imports") return tx.transactionType === 1;
    if (quickFilter === "exports") return tx.transactionType === 2;
    if (quickFilter === "review") return tx.stage === 3;
    if (quickFilter === "today") return isSameDateUtc(tx.transactionDateUtc, today);
    return true;
  });
}

function getFilteredStocks() {
  const search = keywordOf(state.ui.search);
  return state.stocks.filter((row) => includesKeyword([row.productSku, row.productName, row.warehouseCode, row.warehouseName, row.quantity], search));
}

function extractErrorLog(err) {
  if (!err) return "Unknown error";
  if (typeof err === "string") return err;
  return `${err.message || "Unknown error"}${err.stack ? `\n${err.stack}` : ""}`;
}

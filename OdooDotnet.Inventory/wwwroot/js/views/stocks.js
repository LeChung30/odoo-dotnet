/* ── Stocks rendering ── */

function renderStocks() {
  const rows = getFilteredStocks();
  q("stocksTable").innerHTML = rows
    .map((x) => `<tr><td>${escapeHtml(x.productSku)} - ${escapeHtml(x.productName)}</td><td>${escapeHtml(x.warehouseCode)} - ${escapeHtml(x.warehouseName)}</td><td>${x.quantity}</td></tr>`)
    .join("");
}

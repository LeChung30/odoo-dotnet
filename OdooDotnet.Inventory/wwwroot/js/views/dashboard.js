/* ── Dashboard KPI updates ── */

function updateDashboard() {
  const productCount = state.products.length;
  const warehouseCount = state.warehouses.length;

  q("kpiProducts").textContent = productCount;
  q("kpiWarehouses").textContent = warehouseCount;

  const totalStock = state.stocks.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
  q("kpiStock").textContent = totalStock.toLocaleString();

  const today = new Date();
  const todayTx = state.ledger.filter((x) => isSameDateUtc(x.transactionDateUtc, today));

  const todayImports = todayTx.filter((x) => x.transactionType === 1);
  const todayExports = todayTx.filter((x) => x.transactionType === 2);

  q("kpiImportsToday").textContent = todayImports.length;
  q("kpiExportsToday").textContent = todayExports.length;

  const importQty = todayImports.reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);
  const exportQty = todayExports.reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);
  q("kpiImportsQty").textContent = importQty.toLocaleString() + " " + t("field.qty").toLowerCase();
  q("kpiExportsQty").textContent = exportQty.toLocaleString() + " " + t("field.qty").toLowerCase();

  const todayValue = todayTx.reduce((sum, tx) => sum + Number(tx.quantity || 0) * Number(tx.unitPrice || 0), 0);
  q("kpiValueToday").textContent = todayValue.toLocaleString();
}

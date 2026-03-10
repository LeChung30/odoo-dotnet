/* ── Warehouses rendering ── */

function renderWarehouses() {
  const keyword = keywordOf(state.ui.search);
  const visibleWarehouses = state.warehouses.filter((x) => includesKeyword([x.id, x.code, x.name, x.city, x.district], keyword));

  const locationCell = (x) => [x.city, x.district].filter(Boolean).join(", ");

  q("warehousesTable").innerHTML = visibleWarehouses
    .map((x) => `<tr><td>${x.id}</td><td>${escapeHtml(x.code)}</td><td>${escapeHtml(x.name)}</td><td>${escapeHtml(locationCell(x))}</td><td>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-warehouse='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-warehouse='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</td></tr>`)
    .join("");

  q("warehouseCardView").innerHTML = visibleWarehouses
    .map((x) => `<article class='entity-card'><div class='title'>${escapeHtml(x.code)}</div><div>${escapeHtml(x.name)}</div>${locationCell(x) ? `<div class='text-muted' style='font-size:0.82rem'><i class='bi bi-geo-alt me-1'></i>${escapeHtml(locationCell(x))}</div>` : ""}${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-warehouse='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-warehouse='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</article>`)
    .join("");

  const options = `<option value="">-- ${t("field.warehouse")} --</option>` + state.warehouses.map((x) => `<option value='${x.id}'>${x.code} - ${x.name}</option>`).join("");
  q("transactionWarehouse").innerHTML = options;
  q("ledgerWarehouseFilter").innerHTML = options;
}

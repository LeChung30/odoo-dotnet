/* ── Products rendering ── */

function renderProducts() {
  const keyword = keywordOf(state.ui.search);
  const visibleProducts = state.products.filter((x) => includesKeyword([x.id, x.sku, x.name, x.unit], keyword));

  q("productsTable").innerHTML = visibleProducts
    .map((x) => `<tr><td>${x.id}</td><td>${escapeHtml(x.sku)}</td><td>${escapeHtml(x.name)}</td><td>${escapeHtml(x.unit)}</td><td>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-product='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-product='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</td></tr>`)
    .join("");

  q("productCardView").innerHTML = visibleProducts
    .map((x) => `<article class='entity-card'><div class='title'>${escapeHtml(x.sku)}</div><div>${escapeHtml(x.name)}</div><div class='meta'>${escapeHtml(x.unit)}</div>${isAdmin() ? `<div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-product='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-danger' data-del-product='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div>` : ""}</article>`)
    .join("");

  const options = `<option value="">-- ${t("field.product")} --</option>` + state.products.map((x) => `<option value='${x.id}'>${x.sku} - ${x.name}</option>`).join("");
  q("transactionProduct").innerHTML = options;
  q("ledgerProductFilter").innerHTML = options;
}

/* ── Form submission handlers ── */

function wireForms() {
  q("productForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const id = q("productId").value;
    const payload = { sku: q("productSku").value.trim(), name: q("productName").value.trim(), unit: q("productUnit").value.trim() || "pcs" };
    try {
      await api(id ? `/api/products/${id}` : "/api/products", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      hideEditors();
      resetForms();
      await loadData();
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("warehouseForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const id = q("warehouseId").value;
    const payload = {
      code: q("warehouseCode").value.trim(),
      name: q("warehouseName").value.trim(),
      city: q("warehouseCity").value || "",
      district: q("warehouseDistrict").value || "",
      address: q("warehouseAddress").value.trim()
    };
    try {
      await api(id ? `/api/warehouses/${id}` : "/api/warehouses", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      hideEditors();
      resetForms();
      await loadData();
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("transactionForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const id = q("transactionId").value;
    const payload = {
      productId: Number(q("transactionProduct").value),
      warehouseId: Number(q("transactionWarehouse").value),
      transactionType: Number(q("transactionType").value),
      quantity: Number(q("transactionQty").value),
      unitPrice: Number(q("transactionPrice").value || 0),
      referenceNo: q("transactionRef").value || null,
      note: q("transactionNote").value || null,
      stage: Number(q("transactionStage").value),
      transactionDateUtc: q("transactionDate").value ? new Date(q("transactionDate").value).toISOString() : new Date().toISOString()
    };
    try {
      await api(id ? `/api/inventory/transactions/${id}` : "/api/inventory/transactions", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      hideEditors();
      resetForms();
      await loadData();
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("userForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const id = q("userId").value;
    try {
      if (id) {
        await api(`/api/users/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: q("userDisplayName").value.trim(),
            role: q("userRole").value === "Admin" ? 2 : 1,
            isActive: q("userActive").value === "true"
          })
        });
      } else {
        await api("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: q("userUsername").value.trim(),
            displayName: q("userDisplayName").value.trim(),
            password: q("userPassword").value,
            role: q("userRole").value === "Admin" ? 2 : 1
          })
        });
      }
      hideEditors();
      resetForms();
      await loadData();
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  q("ledgerFilterBtn").addEventListener("click", loadLedger);

  q("sqlForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    try {
      await api("/api/system/sql-preference", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preferredEngine: q("sqlPreference").value }) });
      setMessage(t("msg.saved"));
    } catch (err) {
      setMessage(err.message || t("msg.failed"), true, "message", err);
    }
  });

  // Wire warehouse city → district cascade
  populateCitySelect();
  q("warehouseCity").addEventListener("change", () => {
    populateDistrictSelect(q("warehouseCity").value);
  });

  // Set default transaction date to now
  const now = new Date();
  q("transactionDate").value = now.toISOString().slice(0, 16);
}

/* ── Vietnam City / District data ── */
const VN_LOCATIONS = {
  "Hà Nội": ["Ba Đình", "Hoàn Kiếm", "Hai Bà Trưng", "Đống Đa", "Tây Hồ", "Cầu Giấy", "Thanh Xuân", "Hoàng Mai", "Long Biên", "Nam Từ Liêm", "Bắc Từ Liêm", "Hà Đông", "Sơn Tây", "Đông Anh", "Gia Lâm", "Thanh Trì", "Hoài Đức", "Thạch Thất"],
  "TP. Hồ Chí Minh": ["Quận 1", "Quận 3", "Quận 4", "Quận 5", "Quận 6", "Quận 7", "Quận 8", "Quận 10", "Quận 11", "Quận 12", "Bình Thạnh", "Gò Vấp", "Phú Nhuận", "Tân Bình", "Tân Phú", "Thủ Đức", "Bình Tân", "Nhà Bè", "Hóc Môn", "Củ Chi"],
  "Đà Nẵng": ["Hải Châu", "Thanh Khê", "Sơn Trà", "Ngũ Hành Sơn", "Liên Chiểu", "Cẩm Lệ", "Hòa Vang"],
  "Hải Phòng": ["Hồng Bàng", "Ngô Quyền", "Lê Chân", "Kiến An", "Hải An", "Đồ Sơn", "Dương Kinh", "An Dương", "Thủy Nguyên"],
  "Cần Thơ": ["Ninh Kiều", "Bình Thủy", "Cái Răng", "Ô Môn", "Thốt Nốt", "Phong Điền", "Cờ Đỏ", "Vĩnh Thạnh"],
  "Bình Dương": ["Thủ Dầu Một", "Dĩ An", "Thuận An", "Tân Uyên", "Bến Cát", "Bàu Bàng", "Phú Giáo", "Dầu Tiếng", "Bắc Tân Uyên"],
  "Đồng Nai": ["Biên Hòa", "Long Khánh", "Long Thành", "Nhơn Trạch", "Trảng Bom", "Vĩnh Cửu", "Xuân Lộc", "Định Quán", "Thống Nhất"]
};

function populateCitySelect() {
  const sel = q("warehouseCity");
  const current = sel.value;
  sel.innerHTML = `<option value="">-- ${t("field.city") || "Thành phố"} --</option>` +
    Object.keys(VN_LOCATIONS).map(c => `<option value="${c}">${c}</option>`).join("");
  if (current) sel.value = current;
}

function populateDistrictSelect(city) {
  const sel = q("warehouseDistrict");
  const districts = VN_LOCATIONS[city] || [];
  sel.innerHTML = `<option value="">-- ${t("field.district") || "Quận / Xã"} --</option>` +
    districts.map(d => `<option value="${d}">${d}</option>`).join("");
}

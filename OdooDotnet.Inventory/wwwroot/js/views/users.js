/* ── Users rendering ── */

function renderUsers() {
  const keyword = keywordOf(state.ui.search);
  const visibleUsers = state.users.filter((x) => includesKeyword([x.id, x.username, x.displayName, x.role === 2 ? t("role.admin") : t("role.user")], keyword));

  q("usersTable").innerHTML = visibleUsers
    .map((x) => `<tr><td>${x.id}</td><td>${escapeHtml(x.username)}</td><td>${escapeHtml(x.displayName)}</td><td>${x.role === 2 ? t("role.admin") : t("role.user")}</td><td>${x.isActive ? t("status.active") : t("status.inactive")}</td><td><div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-user='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-warning' data-link-user='${x.id}' title='Reset password'><i class='bi bi-link-45deg'></i></button><button class='btn btn-sm btn-outline-danger' data-del-user='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div></td></tr>`)
    .join("");

  q("userCardView").innerHTML = visibleUsers
    .map((x) => `<article class='entity-card'><div class='title'>${escapeHtml(x.username)}</div><div>${escapeHtml(x.displayName)}</div><div class='meta'>${x.role === 2 ? t("role.admin") : t("role.user")} - ${x.isActive ? t("status.active") : t("status.inactive")}</div><div class='actions'><button class='btn btn-sm btn-outline-primary' data-edit-user='${x.id}' title='Update'><i class='bi bi-pencil-square'></i></button><button class='btn btn-sm btn-outline-warning' data-link-user='${x.id}' title='Reset password'><i class='bi bi-link-45deg'></i></button><button class='btn btn-sm btn-outline-danger' data-del-user='${x.id}' title='Delete'><i class='bi bi-trash3'></i></button></div></article>`)
    .join("");
}

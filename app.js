async function api(path, options) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${text}`);
  }
  return res.json();
}

function rowTemplate(item) {
  return `
    <tr data-id="${item.id}">
      <td>${item.id}</td>
      <td><input class="cell" data-field="port" value="${escapeHtml(item.port ?? "")}"></td>
      <td><input class="cell" data-field="vlan" value="${escapeHtml(item.vlan ?? "")}"></td>
      <td><input class="cell" data-field="datajack" value="${escapeHtml(item.datajack ?? "")}"></td>
      <td><input class="cell" data-field="alias" value="${escapeHtml(item.alias ?? "")}"></td>
      <td><input class="cell" data-field="room" value="${escapeHtml(item.room ?? "")}"></td>
      <td class="actions">
        <button class="saveBtn">Save</button>
        <button class="delBtn">Delete</button>
      </td>
    </tr>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function loadTable() {
  const data = await api("/api/switches");
  const tbody = document.getElementById("tbody");
  tbody.innerHTML = data.map(rowTemplate).join("");
}

document.getElementById("refreshBtn").addEventListener("click", loadTable);

document.getElementById("addForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const payload = Object.fromEntries(new FormData(form).entries());

  await api("/api/switches", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  form.reset();
  await loadTable();
});

document.getElementById("tbody").addEventListener("click", async (e) => {
  const tr = e.target.closest("tr");
  if (!tr) return;

  const id = Number(tr.dataset.id);

  if (e.target.classList.contains("saveBtn")) {
    const payload = {};
    tr.querySelectorAll("input.cell").forEach((inp) => {
      payload[inp.dataset.field] = inp.value;
    });

    await api(`/api/switches/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    alert("Saved!");
  }

  if (e.target.classList.contains("delBtn")) {
    if (!confirm("Delete this record?")) return;

    await api(`/api/switches/${id}`, { method: "DELETE" });
    await loadTable();
  }
});

// initial load
loadTable().catch((err) => {
  console.error(err);
  alert("Failed to load data. Check console.");
});

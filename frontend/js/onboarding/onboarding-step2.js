let services = [];

document.addEventListener("DOMContentLoaded", () => {
  // Animación entrada
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.4s ease";
  setTimeout(() => {
    document.body.style.opacity = "1";
  }, 50);

  // Verificar que vino del paso 1
  const onboarding = getOnboarding();
  if (!onboarding.nombre) {
    window.location.replace("onboarding-step1.html");
    return;
  }

  // Cargar servicios guardados si existen
  services = onboarding.services || [];
  renderServices();

  // Eventos
  document.getElementById("btnAddService").addEventListener("click", openModal);
  document.getElementById("btnBack").addEventListener("click", goBack);
  document
    .getElementById("btnContinue")
    .addEventListener("click", handleContinue);
});

function renderServices() {
  const list = document.getElementById("serviceList");
  const empty = document.getElementById("emptyState");
  const count = document.getElementById("serviceCount");

  count.textContent =
    services.length === 0
      ? "Sin servicios"
      : `${services.length} servicio${services.length !== 1 ? "s" : ""}`;

  if (services.length === 0) {
    list.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  list.innerHTML = services
    .map(
      (s, i) => `
    <div class="service-row" id="row-${i}">
      <div class="service-name">${escapeHtml(s.name)}</div>
      <div>
        <div class="price-field">
          <span class="price-currency">S/</span>
          <input
            class="price-input"
            type="number"
            value="${s.price}"
            min="0"
            step="0.01"
            onchange="updatePrice(${i}, this.value)"
          />
        </div>
      </div>
      <div>
        <select class="unit-select" onchange="updateUnit(${i}, this.value)">
          ${["m²", "m", "unidad", "hora", "punto", "global", "kg", "día"]
            .map(
              (u) =>
                `<option value="${u}" ${s.unit === u ? "selected" : ""}>${u}</option>`,
            )
            .join("")}
        </select>
      </div>
      <div class="row-actions">
        <button class="action-btn edit" onclick="openEditModal(${i})" title="Editar">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button class="action-btn del" onclick="deleteService(${i})" title="Eliminar">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
          </svg>
        </button>
      </div>
    </div>
  `,
    )
    .join("");
}

function updatePrice(index, value) {
  services[index].price = parseFloat(value) || 0;
  saveServices();
}

function updateUnit(index, value) {
  services[index].unit = value;
  saveServices();
}

function deleteService(index) {
  if (!confirm(`¿Eliminar "${services[index].name}"?`)) return;
  services.splice(index, 1);
  saveServices();
  renderServices();
  showToast("Servicio eliminado.", "info");
}

function saveServices() {
  const onboarding = getOnboarding();
  onboarding.services = services;
  setOnboarding(onboarding);
}

let editingIndex = null;

function openModal() {
  editingIndex = null;
  document.getElementById("modalTitle").textContent = "Agregar servicio";
  document.getElementById("modalBtnSave").textContent = "Agregar";
  document.getElementById("inputName").value = "";
  document.getElementById("inputPrice").value = "";
  document.getElementById("inputUnit").value = "m²";
  document.getElementById("inputDesc").value = "";
  showModal();
}

function openEditModal(index) {
  editingIndex = index;
  const s = services[index];
  document.getElementById("modalTitle").textContent = "Editar servicio";
  document.getElementById("modalBtnSave").textContent = "Guardar cambios";
  document.getElementById("inputName").value = s.name;
  document.getElementById("inputPrice").value = s.price;
  document.getElementById("inputUnit").value = s.unit;
  document.getElementById("inputDesc").value = s.description || "";
  showModal();
}

function showModal() {
  document.getElementById("modalOverlay").classList.add("open");
  document.getElementById("inputName").focus();
}

function closeModal() {
  document.getElementById("modalOverlay").classList.remove("open");
  editingIndex = null;
}

function saveModal() {
  const name = document.getElementById("inputName").value.trim();
  const price = parseFloat(document.getElementById("inputPrice").value);
  const unit = document.getElementById("inputUnit").value;
  const desc = document.getElementById("inputDesc").value.trim();

  // Validar
  if (!name) return showToast("Ingresa el nombre del servicio.", "error");
  if (isNaN(price) || price < 0)
    return showToast("Ingresa un precio válido.", "error");
  if (!unit) return showToast("Selecciona una unidad.", "error");

  if (editingIndex !== null) {
    // Editar existente
    services[editingIndex] = { name, price, unit, description: desc };
    showToast("Servicio actualizado.", "success");
  } else {
    // Agregar nuevo
    services.push({ name, price, unit, description: desc });
    showToast("Servicio agregado.", "success");
  }

  saveServices();
  renderServices();
  closeModal();
}

function goBack() {
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.3s ease";
  setTimeout(() => {
    window.location.replace("onboarding-step1.html");
  }, 300);
}

function handleContinue() {
  if (services.length === 0) {
    return showToast("Agrega al menos un servicio para continuar.", "error");
  }

  saveServices();

  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.3s ease";
  setTimeout(() => {
    window.location.replace("onboarding-step3.html");
  }, 300);
}

function getOnboarding() {
  return JSON.parse(sessionStorage.getItem("onboarding") || "{}");
}

function setOnboarding(data) {
  sessionStorage.setItem("onboarding", JSON.stringify(data));
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg, type = "info") {
  const existing = document.getElementById("toast");
  if (existing) existing.remove();

  const colors = {
    error: { bg: "#fef2f2", border: "#fecaca", text: "#dc2626" },
    success: { bg: "#f0fdf4", border: "#bbf7d0", text: "#16a34a" },
    info: { bg: "#eef0ff", border: "#c7d2fe", text: "#4f46e5" },
  };
  const c = colors[type] || colors.info;

  const toast = document.createElement("div");
  toast.id = "toast";
  toast.textContent = msg;
  toast.style.cssText = `
    position: fixed; top: 24px; left: 50%;
    transform: translateX(-50%) translateY(-20px);
    background: ${c.bg}; border: 1px solid ${c.border};
    color: ${c.text}; padding: 12px 24px;
    border-radius: 10px; font-size: 14px; font-weight: 500;
    font-family: 'DM Sans', sans-serif;
    box-shadow: 0 4px 20px rgba(0,0,0,0.08);
    z-index: 9999; opacity: 0;
    transition: all 0.3s ease; white-space: nowrap;
  `;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateX(-50%) translateY(0)";
  }, 10);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(-50%) translateY(-20px)";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

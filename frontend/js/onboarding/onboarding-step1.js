document.addEventListener("DOMContentLoaded", () => {
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.4s ease";
  setTimeout(() => {
    document.body.style.opacity = "1";
  }, 50);

  loadSavedData();
  initUploadZone();
});

function loadSavedData() {
  const saved = JSON.parse(sessionStorage.getItem("onboarding") || "{}");

  if (saved.nombre) getField("nombre").value = saved.nombre;
  if (saved.categoria) getField("categoria").value = saved.categoria;
  if (saved.whatsapp) getField("whatsapp").value = saved.whatsapp;
  if (saved.ciudad) getField("ciudad").value = saved.ciudad;

  if (saved.logoPreview) {
    showLogoPreview(saved.logoPreview, saved.logoName, saved.logoSize);
  }
}

function initUploadZone() {
  const zone = document.querySelector(".upload-zone");
  if (!zone) return;

  zone.innerHTML = `
    <input type="file" id="logoInput" accept="image/png, image/jpeg" style="display:none"/>
    <svg fill="none" viewBox="0 0 24 24" stroke="#5B4AF7" stroke-width="1.5" width="32" height="32">
      <polyline points="16 16 12 12 8 16"/>
      <line x1="12" y1="12" x2="12" y2="21"/>
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
    </svg>
    <span class="upload-label">Sube tu logo</span>
    <span class="upload-hint">PNG o JPG (máx. 2MB)</span>
  `;

  zone.addEventListener("click", () => {
    document.getElementById("logoInput").click();
  });

  zone.addEventListener("dragover", (e) => {
    e.preventDefault();
    zone.style.borderColor = "#5B4AF7";
    zone.style.background = "#f0eeff";
  });

  zone.addEventListener("dragleave", () => {
    zone.style.borderColor = "";
    zone.style.background = "";
  });

  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.style.borderColor = "";
    zone.style.background = "";
    const file = e.dataTransfer.files[0];
    if (file) handleLogoFile(file);
  });

  document.getElementById("logoInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handleLogoFile(file);
  });
}

function handleLogoFile(file) {
  if (!["image/png", "image/jpeg"].includes(file.type)) {
    return showToast("Solo se permiten archivos PNG o JPG.", "error");
  }

  if (file.size > 2 * 1024 * 1024) {
    return showToast("El archivo es demasiado grande. Máximo 2MB.", "error");
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const preview = e.target.result;
    const sizeMB = (file.size / 1024 / 1024).toFixed(2);
    showLogoPreview(preview, file.name, sizeMB);

    const saved = JSON.parse(sessionStorage.getItem("onboarding") || "{}");
    saved.logoPreview = preview;
    saved.logoName = file.name;
    saved.logoSize = sizeMB;
    sessionStorage.setItem("onboarding", JSON.stringify(saved));
  };
  reader.readAsDataURL(file);
}

function showLogoPreview(src, name, size) {
  const zone = document.querySelector(".upload-zone");
  zone.innerHTML = `
    <img src="${src}" alt="Logo" style="
      width: 60px; height: 60px;
      border-radius: 10px;
      object-fit: contain;
      border: 1px solid #e2e2e2;
      background: #fff;
    "/>
    <div style="flex:1; text-align:left;">
      <div style="font-size:14px; font-weight:600; color:#333;">${name}</div>
      <div style="font-size:12px; color:#aaa;">${size} MB</div>
    </div>
    <div style="display:flex; gap:8px;">
      <button id="btnChangeLogo" style="
        font-size:13px; color:#5B4AF7; background:#EEF0FF;
        border:none; border-radius:8px; padding:6px 14px;
        cursor:pointer; font-family:inherit; font-weight:500;
      ">Cambiar</button>
      <button id="btnRemoveLogo" style="
        font-size:13px; color:#e24b4a; background:#fef2f2;
        border:none; border-radius:8px; padding:6px 14px;
        cursor:pointer; font-family:inherit; font-weight:500;
      ">Eliminar</button>
    </div>
  `;
  zone.style.flexDirection = "row";
  zone.style.alignItems = "center";
  zone.style.gap = "16px";
  zone.style.cursor = "default";

  document.getElementById("btnChangeLogo").onclick = (e) => {
    e.stopPropagation();
    document.getElementById("logoInput").click();
  };

  document.getElementById("btnRemoveLogo").onclick = (e) => {
    e.stopPropagation();
    removeLogo();
  };
}

function removeLogo() {
  const saved = JSON.parse(sessionStorage.getItem("onboarding") || "{}");
  delete saved.logoPreview;
  delete saved.logoName;
  delete saved.logoSize;
  sessionStorage.setItem("onboarding", JSON.stringify(saved));

  initUploadZone();
}

document
  .querySelector(".btn-primary")
  .addEventListener("click", handleContinue);

function handleContinue() {
  const nombre = getField("nombre").value.trim();
  const categoria = getField("categoria").value;
  const whatsapp = getField("whatsapp").value.trim();
  const ciudad = getField("ciudad").value.trim();

  if (!nombre) return showToast("Ingresa el nombre de tu negocio.", "error");
  if (!categoria) return showToast("Selecciona una categoría.", "error");
  if (!whatsapp) return showToast("Ingresa tu número de WhatsApp.", "error");
  if (!ciudad) return showToast("Ingresa tu ciudad.", "error");

  const saved = JSON.parse(sessionStorage.getItem("onboarding") || "{}");
  saved.nombre = nombre;
  saved.categoria = categoria;
  saved.whatsapp = whatsapp;
  saved.ciudad = ciudad;
  sessionStorage.setItem("onboarding", JSON.stringify(saved));

  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.3s ease";
  setTimeout(() => {
    window.location.href = "onboarding-step2.html";
  }, 300);
}

function getField(name) {
  const fields = {
    nombre: document.querySelectorAll(".field input")[0],
    categoria: document.querySelector(".field select"),
    whatsapp: document.querySelector(".input-with-icon input"),
    ciudad: document.querySelectorAll(".field input")[1],
  };
  return fields[name];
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
    position: fixed;
    top: 24px;
    left: 50%;
    transform: translateX(-50%) translateY(-20px);
    background: ${c.bg};
    border: 1px solid ${c.border};
    color: ${c.text};
    padding: 12px 24px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 500;
    font-family: 'DM Sans', sans-serif;
    box-shadow: 0 4px 20px rgba(0,0,0,0.08);
    z-index: 9999;
    opacity: 0;
    transition: all 0.3s ease;
    white-space: nowrap;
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

// frontend/js/onboarding/onboarding-step3.js

let currentColor = "#5c3eec";
let waColor = "green";

// ─── Init ─────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.4s ease";
  setTimeout(() => {
    document.body.style.opacity = "1";
  }, 50);

  const onboarding = getOnboarding();

  // Verificar pasos anteriores
  if (!onboarding.nombre) {
    window.location.replace("onboarding-step1.html");
    return;
  }
  if (!onboarding.services || onboarding.services.length === 0) {
    window.location.replace("onboarding-step2.html");
    return;
  }

  // Cargar datos guardados
  if (onboarding.color) setColor(onboarding.color, false);
  if (onboarding.welcomeMsg)
    document.getElementById("welcomeMsg").value = onboarding.welcomeMsg;
  if (onboarding.waColor) setWaColor(onboarding.waColor);
  if (onboarding.waIntroMsg)
    document.getElementById("waIntroMsg").value = onboarding.waIntroMsg;

  // Render inicial del preview
  renderPreview();
  updateCounters();
  updateWaMsgPreview();

  // Eventos — color palette
  document.querySelectorAll(".color-swatch[data-color]").forEach((swatch) => {
    swatch.addEventListener("click", () => {
      setColor(swatch.dataset.color, true);
    });
  });

  // Color personalizado
  document.getElementById("customColor").addEventListener("input", (e) => {
    setColor(e.target.value, true);
    // Marcar el swatch custom como seleccionado
    document
      .querySelectorAll(".color-swatch")
      .forEach((s) => s.classList.remove("selected"));
    e.target.closest(".color-swatch").classList.add("selected");
  });

  // Mensaje bienvenida
  document.getElementById("welcomeMsg").addEventListener("input", () => {
    updateCounters();
    renderPreview();
    saveStep3();
  });

  // Opciones WhatsApp
  document.querySelectorAll(".wa-option").forEach((opt) => {
    opt.addEventListener("click", () => {
      setWaColor(opt.dataset.wa);
      saveStep3();
    });
  });

  // Mensaje automático WhatsApp
  document.getElementById("waIntroMsg").addEventListener("input", () => {
    updateWaMsgPreview();
    updateCounters();
    saveStep3();
  });

  // Navegación
  document.getElementById("btnBack").addEventListener("click", goBack);
  document
    .getElementById("btnContinue")
    .addEventListener("click", handleContinue);
});

// ─── Color ────────────────────────────────────────────────
function setColor(color, save) {
  currentColor = color;

  // Marcar swatch seleccionado
  document.querySelectorAll(".color-swatch[data-color]").forEach((s) => {
    s.classList.toggle("selected", s.dataset.color === color);
  });

  // Actualizar preview
  document.getElementById("previewTotal").style.color = color;
  document.querySelector(".preview-total-amount").style.color = color;

  // Actualizar dot "tu color" en WhatsApp
  document.getElementById("waBrandDot").style.background = color;

  // Si waColor es brand, actualizar botón
  if (waColor === "brand") {
    document.getElementById("previewWaBtn").style.background = color;
  }

  if (save) saveStep3();
}

// ─── WhatsApp color ───────────────────────────────────────
function setWaColor(value) {
  waColor = value;

  document.querySelectorAll(".wa-option").forEach((opt) => {
    opt.classList.toggle("selected", opt.dataset.wa === value);
  });

  const colors = {
    green: "#22c55e",
    brand: currentColor,
    dark: "#1a1a2e",
  };

  document.getElementById("previewWaBtn").style.background =
    colors[value] || "#22c55e";
}

// ─── Preview ──────────────────────────────────────────────
function renderPreview() {
  const onboarding = getOnboarding();

  // Nombre y welcome
  document.getElementById("previewName").textContent =
    onboarding.nombre || "Mi Negocio";
  document.getElementById("previewWelcome").textContent =
    document.getElementById("welcomeMsg").value ||
    "Calcula tu cotización al instante";

  // URL
  const slug = onboarding.slug || "mi-negocio";
  document.getElementById("previewUrl").textContent = `cotizapro.com/${slug}`;

  // Logo
  const logoEl = document.getElementById("previewLogo");
  if (onboarding.logoPreview) {
    logoEl.innerHTML = `<img src="${onboarding.logoPreview}" alt="Logo" />`;
  } else {
    logoEl.textContent = "🏪";
  }

  // Servicios (muestra max 3)
  const services = onboarding.services || [];
  const serviceList = document.getElementById("previewServices");
  const shown = services.slice(0, 3);

  let total = 0;
  serviceList.innerHTML = shown
    .map((s) => {
      total += s.price;
      return `
      <div class="preview-service-row">
        <div>
          <div class="preview-service-name">${escapeHtml(s.name)}</div>
          <div class="preview-service-price">S/ ${s.price.toFixed(2)} por ${s.unit}</div>
        </div>
        <div style="font-size:12px;font-weight:700;color:var(--text-primary)">
          S/ ${s.price.toFixed(2)}
        </div>
      </div>
    `;
    })
    .join("");

  if (services.length > 3) {
    serviceList.innerHTML += `
      <div style="font-size:11px;color:var(--text-muted);padding:6px 0;text-align:center;">
        +${services.length - 3} servicios más...
      </div>`;
  }

  document.getElementById("previewTotal").textContent =
    `S/ ${total.toFixed(2)}`;
  document.querySelector(".preview-total-amount").style.color = currentColor;

  updateWaMsgPreview();
}

// ─── WA preview message ───────────────────────────────────
function updateWaMsgPreview() {
  const onboarding = getOnboarding();
  const services = onboarding.services || [];
  const introMsg = document.getElementById("waIntroMsg").value.trim();

  let total = 0;
  const lines = services.slice(0, 3).map((s) => {
    total += s.price;
    return `• ${s.name} → S/ ${s.price.toFixed(2)}`;
  });

  if (services.length > 3) lines.push(`• ...y ${services.length - 3} más`);

  const preview = document.getElementById("waMsgPreview");
  preview.innerHTML = `
    ${escapeHtml(introMsg)}<br/>
    ${lines.join("<br/>")}<br/>
    <strong>💰 Total: S/ ${total.toFixed(2)}</strong>
  `;
}

// ─── Contadores de caracteres ─────────────────────────────
function updateCounters() {
  const welcome = document.getElementById("welcomeMsg");
  const waMsg = document.getElementById("waIntroMsg");
  document.getElementById("charCounter").textContent =
    `${welcome.value.length}/60`;
  document.getElementById("waCharCounter").textContent =
    `${waMsg.value.length}/120`;
}

// ─── Guardar en sessionStorage ────────────────────────────
function saveStep3() {
  const onboarding = getOnboarding();
  onboarding.color = currentColor;
  onboarding.welcomeMsg = document.getElementById("welcomeMsg").value;
  onboarding.waColor = waColor;
  onboarding.waIntroMsg = document.getElementById("waIntroMsg").value;
  setOnboarding(onboarding);
}

// ─── Navegación ───────────────────────────────────────────
function goBack() {
  saveStep3();
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.3s ease";
  setTimeout(() => {
    window.location.replace("onboarding-step2.html");
  }, 300);
}

function handleContinue() {
  saveStep3();
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.3s ease";
  setTimeout(() => {
    window.location.replace("onboarding-step4.html");
  }, 300);
}

// ─── Helpers ─────────────────────────────────────────────
function getOnboarding() {
  return JSON.parse(sessionStorage.getItem("onboarding") || "{}");
}
function setOnboarding(data) {
  sessionStorage.setItem("onboarding", JSON.stringify(data));
}
function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

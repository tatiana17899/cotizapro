// frontend/js/onboarding/onboarding-shared.js
//
// Funciones compartidas usadas por todos los pasos del onboarding
// (step1, step2, step3, step4, step5). Debe cargarse ANTES de
// cualquier onboarding-stepN.js en el HTML.

const ONBOARDING_STORAGE_KEY = "onboarding";

// ─── ESTADO DEL ONBOARDING (sessionStorage) ───────────────
function getOnboarding() {
  try {
    const raw = sessionStorage.getItem(ONBOARDING_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    console.error("Error leyendo el estado del onboarding:", err);
    return {};
  }
}

function setOnboarding(data) {
  try {
    sessionStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Error guardando el estado del onboarding:", err);
  }
}

function clearOnboarding() {
  sessionStorage.removeItem(ONBOARDING_STORAGE_KEY);
}

// ─── SLUG ──────────────────────────────────────────────────
function generateSlug(name) {
  if (!name) return "";
  return name
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quita tildes
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "") // quita caracteres especiales
    .replace(/\s+/g, "-") // espacios -> guiones
    .replace(/-+/g, "-") // colapsa guiones repetidos
    .replace(/^-+|-+$/g, ""); // quita guiones al inicio/final
}

// ─── TOAST (notificación flotante) ────────────────────────
function showToast(message, type = "info") {
  // Reutiliza un contenedor único para todos los toasts
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
    `;
    document.body.appendChild(container);
  }

  const colors = {
    success: { bg: "#ecfdf5", border: "#a7f3d0", text: "#065f46" },
    error: { bg: "#fef2f2", border: "#fecaca", text: "#991b1b" },
    info: { bg: "#eff6ff", border: "#bfdbfe", text: "#1e40af" },
  };
  const c = colors[type] || colors.info;

  const toast = document.createElement("div");
  toast.textContent = message;
  toast.style.cssText = `
    background: ${c.bg};
    border: 1px solid ${c.border};
    color: ${c.text};
    padding: 12px 16px;
    border-radius: 10px;
    font-family: "DM Sans", sans-serif;
    font-size: 14px;
    font-weight: 500;
    box-shadow: 0 4px 12px rgba(0,0,0,0.08);
    opacity: 0;
    transform: translateY(-10px);
    transition: opacity 0.25s ease, transform 0.25s ease;
    max-width: 320px;
  `;

  container.appendChild(toast);

  // Animación de entrada
  requestAnimationFrame(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  });

  // Animación de salida y remoción
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(-10px)";
    setTimeout(() => toast.remove(), 250);
  }, 3000);
}

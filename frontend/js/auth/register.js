// Estado global
let selectedTeamSize = 1;
let recommendedPlan = "starter";

// ─── Team selector ────────────────────────────────────────
function selectTeam(el) {
  document
    .querySelectorAll(".team-option")
    .forEach((o) => o.classList.remove("selected"));
  el.classList.add("selected");
  selectedTeamSize = parseInt(el.dataset.value);
  updatePlanRecommendation();
}

function updatePlanRecommendation() {
  const rec = document.getElementById("planRecommendation");
  const text = document.getElementById("planRecText");

  const plans = {
    1: {
      plan: "starter",
      cls: "starter",
      label: "Starter",
      price: "S/ 20/mes",
      desc: "Perfecto para emprendedores",
    },
    5: {
      plan: "starter",
      cls: "starter",
      label: "Starter",
      price: "S/ 20/mes",
      desc: "Ideal para negocios en crecimiento",
    },
    15: {
      plan: "pro",
      cls: "pro",
      label: "Pro",
      price: "S/ 50/mes",
      desc: "Solicitudes ilimitadas para tu equipo",
    },
    50: {
      plan: "negocio",
      cls: "negocio",
      label: "Negocio",
      price: "S/ 90/mes",
      desc: "Múltiples usuarios y reportes",
    },
  };

  const p = plans[selectedTeamSize];
  recommendedPlan = p.plan;
  rec.className = `plan-recommendation ${p.cls}`;
  text.innerHTML = `Te recomendamos el plan <strong>${p.label}</strong> — ${p.price} · ${p.desc}`;
}

// ─── Register ─────────────────────────────────────────────
document
  .querySelector(".btn-primary")
  .addEventListener("click", handleRegister);

async function handleRegister() {
  const nombre = document.getElementById("negocio").value.trim();
  const email = document.getElementById("email").value.trim();
  const pass = document.getElementById("pass").value;
  const pass2 = document.getElementById("pass2").value;

  if (!nombre || !email || !pass || !pass2)
    return showError("Por favor completa todos los campos.");
  if (pass.length < 8)
    return showError("La contraseña debe tener mínimo 8 caracteres.");
  if (pass !== pass2) return showError("Las contraseñas no coinciden.");

  setLoading(true);
  hideError();

  const negocioSlug = generateSlug(nombre);

  // 1. Crear usuario en Auth
  const { error: authError } = await supabaseClient.auth.signUp({
    email,
    password: pass,
    options: {
      data: { nombre, slug: negocioSlug },
    },
  });

  if (
    authError &&
    !authError.message.toLowerCase().includes("already registered")
  ) {
    setLoading(false);
    return showError(translateError(authError.message));
  }

  // 2. Iniciar sesión
  const { data: loginData, error: loginError } =
    await supabaseClient.auth.signInWithPassword({ email, password: pass });

  if (loginError) {
    setLoading(false);
    return showError("Error al iniciar sesión. Intenta de nuevo.");
  }

  // 3. ¿Ya tiene negocio?
  const { data: existingBiz } = await supabaseClient
    .from("businesses")
    .select("id, onboarding_completed")
    .eq("user_id", loginData.user.id)
    .single();

  if (existingBiz) {
    setLoading(false);
    window.location.replace(
      existingBiz.onboarding_completed
        ? "dashboard.html"
        : "onboarding-step1.html",
    );
    return;
  }

  // 4. Crear negocio
  const { error: bizError } = await supabaseClient.from("businesses").insert({
    user_id: loginData.user.id,
    name: nombre,
    slug: negocioSlug,
    plan: recommendedPlan,
    team_size: selectedTeamSize,
    onboarding_completed: false,
  });

  if (bizError) {
    setLoading(false);
    return showError("Error al crear el negocio. Intenta de nuevo.");
  }

  // 5. Guardar en sessionStorage para el onboarding
  sessionStorage.setItem(
    "onboarding",
    JSON.stringify({
      nombre,
      slug: negocioSlug,
      team_size: selectedTeamSize,
      plan: recommendedPlan,
    }),
  );

  setLoading(false);
  window.location.replace("onboarding-step1.html");
}

// ─── Helpers ─────────────────────────────────────────────
function generateSlug(name) {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 35);
  return `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function togglePass(id, btn) {
  const input = document.getElementById(id);
  const isText = input.type === "text";
  input.type = isText ? "password" : "text";
  btn.innerHTML = isText
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
}

function translateError(msg) {
  const errors = {
    "User already registered": "Este correo ya tiene una cuenta.",
    "user already registered": "Este correo ya tiene una cuenta.",
    "Email address already registered": "Este correo ya tiene una cuenta.",
    "Invalid email": "El correo no es válido.",
    "Password should be at least 6": "La contraseña es muy corta.",
    "Unable to validate email address": "El correo no es válido.",
    "email rate limit exceeded": "Demasiados intentos. Espera unos minutos.",
  };
  for (const key in errors) {
    if (msg.toLowerCase().includes(key.toLowerCase())) return errors[key];
  }
  return "Ocurrió un error. Intenta de nuevo.";
}

function showError(msg) {
  const el = document.getElementById("error-msg");
  if (el) {
    el.textContent = msg;
    el.style.display = "block";
  }
}

function hideError() {
  const el = document.getElementById("error-msg");
  if (el) el.style.display = "none";
}

function setLoading(state) {
  const btn = document.querySelector(".btn-primary");
  if (btn) {
    btn.disabled = state;
    btn.textContent = state ? "Creando cuenta..." : "Crear cuenta gratis";
  }
}

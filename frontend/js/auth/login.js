function togglePass(id, btn) {
  const input = document.getElementById(id);
  const isText = input.type === "text";
  input.type = isText ? "password" : "text";
  btn.innerHTML = isText
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
}

document.querySelector(".btn-primary").addEventListener("click", handleLogin);

document.addEventListener("keydown", function (e) {
  if (e.key === "Enter") handleLogin();
});

async function handleLogin() {
  const email = document.getElementById("email").value.trim();
  const pass = document.getElementById("pass").value;

  if (!email || !pass) {
    return showError("Por favor completa todos los campos.");
  }

  setLoading(true);
  hideError();

  // 1. Iniciar sesión
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password: pass,
  });

  if (error) {
    setLoading(false);
    return showError(translateError(error.message));
  }

  // 2. Verificar estado del onboarding.
  // Usamos maybeSingle() en vez de single(): si el usuario aún no tiene
  // fila en "businesses" (por ejemplo, se registró pero nunca llegó a
  // completar el paso 1), maybeSingle() devuelve `data: null` sin lanzar
  // error. single() en cambio lanza un error (PGRST116) cuando no hay
  // filas, lo cual podíamos estar ignorando silenciosamente.
  const { data: business, error: bizError } = await supabaseClient
    .from("businesses")
    .select("onboarding_completed")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (bizError) {
    console.error("Error consultando el negocio:", bizError);
    setLoading(false);
    return showError(
      "Ocurrió un error al verificar tu cuenta. Intenta de nuevo.",
    );
  }

  setLoading(false);

  // 3. Redirigir según estado:
  //    - Sin fila en "businesses" (nunca empezó) -> onboarding desde el inicio
  //    - Fila existe pero onboarding_completed = false -> onboarding desde el inicio
  //    - onboarding_completed = true -> dashboard
  if (!business || business.onboarding_completed !== true) {
    window.location.replace("onboarding-step1.html");
  } else {
    window.location.replace("../../html/dashboard.html");
  }
}

function translateError(msg) {
  const errors = {
    "Invalid login credentials": "Correo o contraseña incorrectos.",
    "Email not confirmed": "Confirma tu correo antes de ingresar.",
    "Too many requests": "Demasiados intentos. Espera unos minutos.",
  };
  for (const key in errors) {
    if (msg.includes(key)) return errors[key];
  }
  return "Ocurrió un error. Intenta de nuevo.";
}

function showError(msg) {
  const el = document.getElementById("error-msg");
  el.textContent = msg;
  el.style.display = "block";
}

function hideError() {
  const el = document.getElementById("error-msg");
  el.style.display = "none";
}

function setLoading(state) {
  const btn = document.querySelector(".btn-primary");
  btn.disabled = state;
  btn.textContent = state ? "Iniciando sesión..." : "Iniciar sesión";
}

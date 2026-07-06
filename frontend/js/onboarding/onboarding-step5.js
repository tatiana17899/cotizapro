// frontend/js/onboarding/onboarding-step5.js

document.addEventListener("DOMContentLoaded", async () => {
  const onboarding = getOnboarding();

  // Mostrar URL
  const slug = onboarding.slug || "";
  const url = `cotizapro.com/${slug}`;
  document.getElementById("successUrl").textContent = url;

  // Marcar onboarding_completed = true en Supabase
  await markOnboardingComplete();

  // Countdown 5 segundos
  startCountdown();
});

async function markOnboardingComplete() {
  try {
    const {
      data: { session },
    } = await supabaseClient.auth.getSession();
    if (!session) return;

    await supabaseClient
      .from("businesses")
      .update({ onboarding_completed: true })
      .eq("user_id", session.user.id);

    // Limpiar sessionStorage
    sessionStorage.removeItem("onboarding");
  } catch (err) {
    console.error("Error marcando onboarding completo:", err);
  }
}

function startCountdown() {
  let seconds = 5;
  const bar = document.getElementById("countdownBar");
  const text = document.getElementById("countdownText");

  // Animar barra de 100% a 0%
  setTimeout(() => {
    bar.style.width = "0%";
  }, 50);

  const interval = setInterval(() => {
    seconds--;
    text.innerHTML = `Redirigiendo al dashboard en <strong>${seconds}</strong> segundos...`;

    if (seconds <= 0) {
      clearInterval(interval);
      window.location.replace("dashboard.html");
    }
  }, 1000);
}

function getOnboarding() {
  return JSON.parse(sessionStorage.getItem("onboarding") || "{}");
}

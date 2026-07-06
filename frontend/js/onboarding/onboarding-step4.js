// frontend/js/onboarding/onboarding-step4.js

let publicUrl = "";
let brandColor = "#5c3eec";
let qrCanvas = null;

document.addEventListener("DOMContentLoaded", async () => {
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.4s ease";
  setTimeout(() => {
    document.body.style.opacity = "1";
  }, 50);

  const onboarding = getOnboarding();

  // Verificar pasos anteriores
  if (!onboarding.nombre) {
    showToast("Completa el paso 1 primero.", "error");
    setTimeout(() => window.location.replace("onboarding-step1.html"), 1500);
    return;
  }
  if (!onboarding.services || onboarding.services.length === 0) {
    showToast("Agrega al menos un servicio primero.", "error");
    setTimeout(() => window.location.replace("onboarding-step2.html"), 1500);
    return;
  }

  brandColor = onboarding.color || "#5c3eec";

  const slug = onboarding.slug || generateSlug(onboarding.nombre);
  publicUrl = `cotizapro.com/${slug}`;

  document.getElementById("linkUrl").textContent = publicUrl;
  document.getElementById("qrUrlLabel").textContent = publicUrl;

  // ── Eventos primero: así "Volver" y "Continuar" funcionan SIEMPRE,
  // incluso si algo falla más abajo (Supabase, generación de QR, etc.) ──
  document.getElementById("btnBack").addEventListener("click", goBack);
  document
    .getElementById("btnContinue")
    .addEventListener("click", handleContinue);
  document.getElementById("btnCopy").addEventListener("click", copyLink);
  document.getElementById("shareCopy").addEventListener("click", copyLink);
  document.getElementById("shareWa").addEventListener("click", shareWhatsApp);
  document.getElementById("shareFb").addEventListener("click", shareFacebook);
  document.getElementById("shareIg").addEventListener("click", shareInstagram);
  document.getElementById("btnSendWa").addEventListener("click", shareWhatsApp);
  document
    .getElementById("btnDownloadQr")
    .addEventListener("click", downloadQR);

  // 1. Guardar en Supabase (ya tiene su propio try/catch interno)
  await saveToSupabase(onboarding, slug);

  // 2. Generar QR (blindado: un fallo aquí no debe romper la página)
  try {
    generateDecoratedQR(onboarding);
  } catch (err) {
    console.error("Error generando el QR:", err);
    showToast("No se pudo generar el código QR.", "error");
  }

  // 3. Mensaje WhatsApp (blindado igual)
  try {
    renderWaMsg(onboarding);
  } catch (err) {
    console.error("Error generando el mensaje de WhatsApp:", err);
  }
});

// ─── GUARDAR EN SUPABASE ──────────────────────────────────
async function saveToSupabase(onboarding, slug) {
  const loadingEl = document.getElementById("savingIndicator");
  if (loadingEl) loadingEl.style.display = "flex";

  try {
    // Obtener sesión activa
    const {
      data: { session },
    } = await supabaseClient.auth.getSession();
    if (!session) {
      showToast("Sesión expirada. Inicia sesión de nuevo.", "error");
      setTimeout(() => window.location.replace("login.html"), 2000);
      return;
    }

    const userId = session.user.id;

    // 1. Subir logo a Supabase Storage si existe
    let logoUrl = null;
    if (onboarding.logoPreview) {
      logoUrl = await uploadLogo(onboarding.logoPreview, slug);
    }

    // 2. Actualizar businesses
    const { error: bizError } = await supabaseClient
      .from("businesses")
      .update({
        name: onboarding.nombre,
        category: onboarding.categoria || null,
        whatsapp: onboarding.whatsapp || null,
        city: onboarding.ciudad || null,
        logo_url: logoUrl,
        slug: slug,
        onboarding_completed: false, // se marca true en step 5
      })
      .eq("user_id", userId);

    if (bizError) throw bizError;

    // 3. Obtener business_id
    const { data: biz } = await supabaseClient
      .from("businesses")
      .select("id")
      .eq("user_id", userId)
      .single();

    if (!biz) throw new Error("No se encontró el negocio.");

    const businessId = biz.id;

    // 4. Guardar servicios — primero borrar los anteriores
    await supabaseClient
      .from("services")
      .delete()
      .eq("business_id", businessId);

    const servicesToInsert = onboarding.services.map((s, i) => ({
      business_id: businessId,
      name: s.name,
      description: s.description || null,
      price: s.price,
      unit: s.unit,
      position: i,
      is_active: true,
    }));

    const { error: svcError } = await supabaseClient
      .from("services")
      .insert(servicesToInsert);

    if (svcError) throw svcError;

    // 5. Guardar page_settings
    const { error: psError } = await supabaseClient
      .from("page_settings")
      .upsert(
        {
          business_id: businessId,
          primary_color: onboarding.color || "#5c3eec",
          welcome_msg:
            onboarding.welcomeMsg || "Calcula tu cotización al instante",
          show_whatsapp: true,
          banner_text:
            onboarding.waIntroMsg || "Hola! Me interesa cotizar lo siguiente:",
        },
        { onConflict: "business_id" },
      );

    if (psError) throw psError;

    // Guardar business_id en sessionStorage para step 5
    const saved = getOnboarding();
    saved.businessId = businessId;
    saved.savedToSupabase = true;
    setOnboarding(saved);

    showToast("¡Datos guardados correctamente! ✓", "success");
  } catch (err) {
    console.error("Error guardando en Supabase:", err);
    showToast("Error al guardar. Verifica tu conexión.", "error");
  } finally {
    if (loadingEl) loadingEl.style.display = "none";
  }
}

// ─── SUBIR LOGO ───────────────────────────────────────────
async function uploadLogo(base64, slug) {
  try {
    // Convertir base64 a Blob
    const res = await fetch(base64);
    const blob = await res.blob();
    const ext = blob.type === "image/png" ? "png" : "jpg";
    const filePath = `logos/${slug}-${Date.now()}.${ext}`;

    const { error } = await supabaseClient.storage
      .from("business-assets")
      .upload(filePath, blob, { upsert: true });

    if (error) throw error;

    const { data } = supabaseClient.storage
      .from("business-assets")
      .getPublicUrl(filePath);

    return data.publicUrl;
  } catch (err) {
    console.warn("No se pudo subir el logo:", err);
    return null;
  }
}

// ─── QR DECORADO ──────────────────────────────────────────
function generateDecoratedQR(onboarding) {
  const container = document.getElementById("qrCanvas");
  container.innerHTML = "";

  const size = 240;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size + 20;
  container.appendChild(canvas);
  qrCanvas = canvas;

  const ctx = canvas.getContext("2d");

  // Fondo degradado con color del cliente
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, brandColor);
  grad.addColorStop(1, darkenColor(brandColor, 40));
  ctx.fillStyle = grad;
  roundRect(ctx, 0, 0, size, size + 20, 18);
  ctx.fill();

  // Área blanca del QR
  const qrSize = 170;
  const qrPad = 10;
  const qrX = (size - qrSize) / 2;
  const qrY = 26;

  ctx.fillStyle = "#ffffff";
  roundRect(
    ctx,
    qrX - qrPad,
    qrY - qrPad,
    qrSize + qrPad * 2,
    qrSize + qrPad * 2,
    12,
  );
  ctx.fill();

  // Badge ESCANÉAME
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  roundRect(ctx, size / 2 - 52, 6, 104, 16, 8);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 9px DM Sans, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("📱  ESCANÉAME", size / 2, 14);

  // Generar QR en div temporal
  const tempDiv = document.createElement("div");
  tempDiv.style.display = "none";
  document.body.appendChild(tempDiv);

  new QRCode(tempDiv, {
    text: `https://${publicUrl}`,
    width: qrSize,
    height: qrSize,
    colorDark: "#0f0f1a",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });

  setTimeout(() => {
    const qrEl =
      tempDiv.querySelector("canvas") || tempDiv.querySelector("img");
    if (!qrEl) {
      document.body.removeChild(tempDiv);
      return;
    }

    const drawQR = (src) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
        drawLogoOnQR(ctx, onboarding, qrX, qrY, qrSize, size);
      };
      img.src = src;
    };

    if (qrEl.tagName === "CANVAS") {
      drawQR(qrEl.toDataURL());
    } else {
      drawQR(qrEl.src);
    }

    document.body.removeChild(tempDiv);
  }, 400);
}

function drawLogoOnQR(ctx, onboarding, qrX, qrY, qrSize, size) {
  const logoSize = 46;
  const cx = qrX + qrSize / 2;
  const cy = qrY + qrSize / 2;

  const drawText = () => {
    // Nombre del negocio
    const textY = qrY + qrSize + 12 + 14;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px DM Sans, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const nombre = onboarding.nombre || "Mi Negocio";
    ctx.fillText(
      nombre.length > 24 ? nombre.slice(0, 24) + "..." : nombre,
      size / 2,
      textY,
    );
    // URL
    ctx.font = "10px DM Sans, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillText(publicUrl, size / 2, textY + 16);
  };

  if (onboarding.logoPreview) {
    const img = new Image();
    img.onload = () => {
      // Fondo blanco detrás del logo
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx, cy, logoSize / 2 + 5, 0, Math.PI * 2);
      ctx.fill();

      // Logo circular
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, logoSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        img,
        cx - logoSize / 2,
        cy - logoSize / 2,
        logoSize,
        logoSize,
      );
      ctx.restore();
      drawText();
    };
    img.src = onboarding.logoPreview;
  } else {
    // Inicial con fondo de color
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(cx, cy, logoSize / 2 + 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = brandColor;
    ctx.beginPath();
    ctx.arc(cx, cy, logoSize / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.font = `bold 20px DM Sans, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((onboarding.nombre || "N")[0].toUpperCase(), cx, cy);
    drawText();
  }
}

function darkenColor(hex, amount) {
  if (!hex || hex[0] !== "#") return "#333";
  let r = Math.max(0, parseInt(hex.slice(1, 3), 16) - amount);
  let g = Math.max(0, parseInt(hex.slice(3, 5), 16) - amount);
  let b = Math.max(0, parseInt(hex.slice(5, 7), 16) - amount);
  return `rgb(${r},${g},${b})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function downloadQR() {
  if (!qrCanvas) return showToast("El QR aún se está generando.", "info");
  const link = document.createElement("a");
  link.download = `qr-${publicUrl.replace("cotizapro.com/", "")}.png`;
  link.href = qrCanvas.toDataURL("image/png");
  link.click();
  showToast("QR descargado ✓", "success");
}

// ─── MENSAJE WHATSAPP ─────────────────────────────────────
function renderWaMsg(onboarding) {
  const box = document.getElementById("waMsgBox");
  const intro =
    onboarding.waIntroMsg || "Hola! Me interesa cotizar lo siguiente:";
  const msg = `${intro}\n\n📍 ${onboarding.nombre}\n🔗 https://${publicUrl}`;

  // Guardamos el mensaje "crudo" (con saltos de línea reales) para usarlo
  // al compartir, y lo mostramos en el box respetando los saltos de línea.
  box.dataset.rawMsg = msg;
  box.style.whiteSpace = "pre-line";
  box.textContent = msg;
}

// ─── COPIAR ENLACE ────────────────────────────────────────
function copyLink() {
  const fullUrl = `https://${publicUrl}`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(fullUrl)
      .then(() => showToast("Enlace copiado ✓", "success"))
      .catch(() => fallbackCopy(fullUrl));
  } else {
    fallbackCopy(fullUrl);
  }
}

function fallbackCopy(text) {
  // Respaldo para navegadores/contextos sin permiso de portapapeles (http, etc.)
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand("copy");
    showToast("Enlace copiado ✓", "success");
  } catch (err) {
    showToast("No se pudo copiar. Copia el enlace manualmente.", "error");
  }
  document.body.removeChild(textarea);
}

// ─── COMPARTIR ────────────────────────────────────────────
function shareWhatsApp() {
  const box = document.getElementById("waMsgBox");
  const msg =
    (box && box.dataset.rawMsg) || `Mira mi página: https://${publicUrl}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
}

function shareFacebook() {
  const fullUrl = `https://${publicUrl}`;
  const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullUrl)}`;
  window.open(fbUrl, "_blank", "noopener,noreferrer,width=600,height=500");
}

function shareInstagram() {
  // Instagram no ofrece un endpoint web de "compartir link" como FB/WhatsApp.
  // La práctica estándar es copiar el enlace para que el usuario lo pegue
  // en su bio o en una historia/publicación.
  copyLink();
  showToast(
    "Enlace copiado. Pégalo en tu bio o historia de Instagram.",
    "info",
  );
}

// ─── NAVEGACIÓN ───────────────────────────────────────────
function goBack() {
  window.location.href = "onboarding-step3.html";
}

async function handleContinue() {
  window.location.href = "onboarding-step5.html";
}

/**
 * Cloudflare Pages Function: POST /api/kontakt
 * Sender tilbudsformularen som e-mail via Resend (https://resend.com).
 *
 * Miljøvariabler (Cloudflare Pages → Settings → Variables and Secrets):
 *   RESEND_API_KEY      (påkrævet, som "Secret")  API-nøgle fra Resend (RESEND_API virker også)
 *   MAIL_FROM           (valgfri)  Afsender, fx "Munk Byg <kontakt@munkbyg.dk>". Domænet skal være verificeret i Resend.
 *   MAIL_TO             (valgfri)  Modtager(e), kommasepareret. Standard: info@munkbyg.dk
 *   SEND_CONFIRMATION   (valgfri)  "true" = send også en kvittering til kunden
 *   TURNSTILE_SECRET_KEY (anbefalet, som "Secret")  Secret key fra Cloudflare Turnstile.
 *                        Uden den springes spam-tjekket over.
 */

const LIMITS = { fornavn: 80, efternavn: 80, email: 200, telefon: 40, besked: 2000 };

export async function onRequestPost({ request, env }) {
  const apiKey = env.RESEND_API_KEY || env.RESEND_API || env.RESEND_KEY;
  if (!apiKey) {
    return json({ ok: false, error: "not_configured" }, 503);
  }

  let data;
  try {
    data = await request.formData();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }

  // Spam-fælde: feltet er skjult for mennesker
  if (data.get("website")) return json({ ok: true });

  // Cloudflare Turnstile
  if (env.TURNSTILE_SECRET_KEY) {
    const token = String(data.get("cf-turnstile-response") || "");
    const human = token && (await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, request.headers.get("CF-Connecting-IP")));
    if (!human) return json({ ok: false, error: "captcha" }, 403);
  }

  const f = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    f[key] = String(data.get(key) || "").trim().slice(0, max);
  }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email);
  if (!f.fornavn || !f.besked || !emailOk) {
    return json({ ok: false, error: "invalid" }, 422);
  }

  const name = `${f.fornavn} ${f.efternavn}`.trim();
  const from = env.MAIL_FROM || "Munk Byg <kontakt@munkbyg.dk>";
  const to = (env.MAIL_TO || "info@munkbyg.dk").split(",").map((s) => s.trim()).filter(Boolean);

  const rows = [
    ["Navn", name],
    ["E-mail", f.email],
    ["Telefon", f.telefon || "–"],
  ];
  const html = `
    <div style="font-family:Arial,sans-serif;font-size:15px;color:#2d2d2d;line-height:1.6">
      <h2 style="color:#2c455f;margin:0 0 16px">Ny tilbudsforespørgsel fra munkbyg.dk</h2>
      <table style="border-collapse:collapse;margin-bottom:16px">
        ${rows.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#865d33"><b>${k}</b></td><td>${esc(v)}</td></tr>`).join("")}
      </table>
      <p style="margin:0 0 4px;color:#865d33"><b>Besked</b></p>
      <p style="white-space:pre-wrap;margin:0;padding:12px 16px;background:#f5f1ea;border-radius:6px">${esc(f.besked)}</p>
    </div>`;
  const text = `Ny tilbudsforespørgsel fra munkbyg.dk\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nBesked:\n${f.besked}\n`;

  const sent = await sendMail(apiKey, {
    from,
    to,
    reply_to: f.email,
    subject: `Tilbudsforespørgsel fra ${name}`,
    html,
    text,
  });
  if (!sent.ok) {
    console.error("Resend fejl", sent.status, sent.body);
    return json({ ok: false, error: "send_failed" }, 502);
  }

  if (env.SEND_CONFIRMATION === "true") {
    await sendMail(apiKey, {
      from,
      to: [f.email],
      reply_to: to[0],
      subject: "Tak for din henvendelse – Munk Byg",
      text:
        `Hej ${f.fornavn}\n\nTak for din henvendelse. Vi har modtaget din besked og vender tilbage hurtigst muligt.\n\n` +
        `Din besked:\n${f.besked}\n\nVenlig hilsen\nMunk Byg ApS\nTlf. 51 22 65 25 · info@munkbyg.dk\nØstergade 7B, 6840 Oksbøl`,
    }).catch(() => {});
  }

  return json({ ok: true });
}

export function onRequestGet() {
  return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });
}

async function verifyTurnstile(secret, token, ip) {
  try {
    const body = new FormData();
    body.append("secret", secret);
    body.append("response", token);
    if (ip) body.append("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const out = await res.json();
    if (!out.success) console.warn("Turnstile afvist", JSON.stringify(out["error-codes"] || []));
    return out.success === true;
  } catch (e) {
    console.error("Turnstile-fejl", e);
    return false;
  }
}

async function sendMail(apiKey, payload) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return { ok: res.ok, status: res.status, body: res.ok ? "" : await res.text() };
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

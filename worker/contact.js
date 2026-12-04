// Handler de POST /api/contact (lo llama worker/index.js)
// Envía el mensaje del formulario de contacto usando la API de Resend.

const MAX = { name: 100, email: 200, subject: 150, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8" },
    });

const escapeHtml = (str) =>
    str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function handleContact(request, env) {
    if (!env.RESEND_API_KEY) {
        return json({ ok: false, error: "server_not_configured" }, 500);
    }

    let data;
    try {
        const contentType = request.headers.get("Content-Type") || "";
        data = contentType.includes("application/json")
            ? await request.json()
            : Object.fromEntries(await request.formData());
    } catch {
        return json({ ok: false, error: "invalid_body" }, 400);
    }

    // Honeypot anti-spam: los humanos no completan este campo oculto
    if (data.website) {
        return json({ ok: true });
    }

    const fields = {};
    for (const key of Object.keys(MAX)) {
        fields[key] = String(data[key] ?? "").trim();
    }

    if (!fields.name || !fields.message || !EMAIL_RE.test(fields.email)) {
        return json({ ok: false, error: "invalid_fields" }, 400);
    }
    for (const [key, max] of Object.entries(MAX)) {
        if (fields[key].length > max) {
            return json({ ok: false, error: "field_too_long", field: key }, 400);
        }
    }

    const subject = fields.subject || "Nuevo mensaje desde la web";
    const html = `
        <h2>Nuevo mensaje desde la web</h2>
        <p><strong>Nombre:</strong> ${escapeHtml(fields.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(fields.email)}</p>
        <p><strong>Asunto:</strong> ${escapeHtml(subject)}</p>
        <p><strong>Mensaje:</strong></p>
        <p style="white-space:pre-wrap">${escapeHtml(fields.message)}</p>`;

    const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            from: env.CONTACT_FROM_EMAIL || "Web eminoli <contacto@eminoli.site>",
            to: [env.CONTACT_TO_EMAIL || "eminoli.dev@gmail.com"],
            reply_to: fields.email,
            subject: `[eminoli] ${subject}`,
            html,
            text: `Nombre: ${fields.name}\nEmail: ${fields.email}\nAsunto: ${subject}\n\n${fields.message}`,
        }),
    });

    if (!resendResponse.ok) {
        console.error("Resend error", resendResponse.status, await resendResponse.text());
        return json({ ok: false, error: "send_failed" }, 502);
    }

    return json({ ok: true });
}

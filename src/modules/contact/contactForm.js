// Envío del formulario de contacto a la Pages Function /api/contact (Resend)

const MESSAGES = {
    SPA: {
        sending: "Enviando...",
        success: "¡Gracias! Tu mensaje fue enviado.",
        invalid: "Completá nombre, un email válido y el mensaje.",
        error: "No se pudo enviar el mensaje. Probá de nuevo o escribime por email.",
    },
    ENG: {
        sending: "Sending...",
        success: "Thanks! Your message has been sent.",
        invalid: "Please fill in your name, a valid email and the message.",
        error: "The message could not be sent. Please try again or email me.",
    },
};

const t = (key) => MESSAGES[sessionStorage.getItem("T_Language") === "ENG" ? "ENG" : "SPA"][key];

const initializeContactForm = () => {
    const form = document.getElementById("contactForm");
    if (!form) return;

    const status = form.querySelector(".contact-form-status");
    const button = form.querySelector('button[type="submit"]');

    const setStatus = (type, text) => {
        status.className = `contact-form-status${type ? ` is-${type}` : ""}`;
        status.textContent = text || "";
    };

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        setStatus(null);

        if (!form.checkValidity()) {
            setStatus("error", t("invalid"));
            return;
        }

        const originalLabel = button.textContent;
        button.disabled = true;
        button.textContent = t("sending");

        try {
            const response = await fetch(form.action, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(Object.fromEntries(new FormData(form))),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.ok) throw new Error(result.error || response.status);
            form.reset();
            setStatus("success", t("success"));
        } catch (err) {
            console.error("Contact form error:", err);
            setStatus("error", t("error"));
        } finally {
            button.disabled = false;
            button.textContent = originalLabel;
        }
    });
};

export default initializeContactForm;

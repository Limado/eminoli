// Worker de eminoli.site
// Cloudflare sirve primero los archivos estáticos de dist/ (sección [assets] de wrangler.toml).
// Solo las rutas que NO son un archivo llegan acá: /api/contact y cualquier 404.
import { handleContact, json } from "./contact.js";

export default {
    async fetch(request, env) {
        const { pathname } = new URL(request.url);

        if (pathname === "/api/contact") {
            if (request.method !== "POST") {
                return json({ ok: false, error: "method_not_allowed" }, 405);
            }
            return handleContact(request, env);
        }

        // Resto: delegar en los assets (devuelve 404.html si no existe)
        return env.ASSETS.fetch(request);
    },
};

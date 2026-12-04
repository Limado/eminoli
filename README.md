# eminoli
Sitio web personal → https://eminoli.site

## Cómo se publica

Hosting: **Cloudflare Workers** (Worker `eminoli`) con *Static Assets*, conectado a este repo de GitHub (Workers Builds).

| Rama          | Qué pasa en cada push                                                                 |
|---------------|---------------------------------------------------------------------------------------|
| `main`        | Build + `npx wrangler deploy` → **producción** (https://eminoli.site)                 |
| otras ramas   | Build + `npx wrangler preview` → **Preview** con URL propia por rama (no toca producción) |

Preview URL: `<rama>-eminoli.eminoli-dev.workers.dev` (ej. `development-eminoli.eminoli-dev.workers.dev`).
Las Previews **no heredan** variables ni secretos de producción: para que el formulario funcione en una Preview
hay que cargar también ahí `RESEND_API_KEY`.

En cada build Cloudflare clona el repo, corre `npm run build` (webpack genera `dist/`) y despliega según `wrangler.toml`:

- `dist/` → archivos estáticos, servidos directamente.
- `worker/index.js` → código que corre en el servidor. Solo recibe las rutas que **no** son un archivo de `dist/`:
  `/api/contact` (formulario) y los 404 (responde `404.html`).

Flujo de trabajo: trabajar en `development` → revisar el preview → merge a `main`.

## Formulario de contacto (Resend)

- `src/modules/contact/contactForm.js` → el navegador hace `POST /api/contact`.
- `worker/contact.js` → valida los datos (campos obligatorios, largo máximo, honeypot anti-spam) y llama a la API de Resend.
- Variables (en `wrangler.toml`): `CONTACT_TO_EMAIL` (destino), `CONTACT_FROM_EMAIL` (remitente `@eminoli.site`, dominio verificado en Resend).
- Secreto (en el dashboard de Cloudflare): `RESEND_API_KEY`. Nunca en el repo.

## Configuración inicial (una sola vez)

1. **DNS de `eminoli.site` → Cloudflare** (el dominio sigue registrado en Namecheap; solo cambia quién maneja el DNS):
   1. Cloudflare → *Add a domain* → `eminoli.site` → plan Free.
   2. Namecheap → Domain List → `eminoli.site` → *Nameservers*: **Custom DNS** con los 2 nameservers que da Cloudflare.
   3. Esperar a que Cloudflare marque el dominio como *Active*.
   4. DNS → Records: borrar los registros importados que apunten a otro hosting (ej. `A` a `185.199.x.x`
      o `CNAME` a `limado.github.io`). Conservar los MX si hay correo. El registro del sitio lo crea Cloudflare en el paso 7.
2. **Resend**:
   1. Resend → Domains → *Add domain* → `eminoli.site`. Cargar en Cloudflare los registros DNS que pide
      (DKIM en `resend._domainkey` + MX/SPF en `send.eminoli.site`; no afectan el correo del dominio raíz).
      Resend ofrece cargarlos automáticamente en Cloudflare. Esperar estado *Verified*.
   2. Resend → API Keys → *Create API key* exclusiva para este sitio, permiso **Sending access**, dominio `eminoli.site`.
3. **Rama `main` con el código fuente**: antes `main` contenía solo el build que publicaba GitHub Pages
   (sin historia común con `development`). Reemplazarla con el contenido de `development`, después de desactivar GitHub Pages.
4. **Crear el Worker**: Workers & Pages → Create application → From Git repository → Continue with GitHub → `Limado/eminoli`:
   - Project name: `eminoli` (debe coincidir con `name` en `wrangler.toml`)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Non-production branch deploy command: `npx wrangler preview` (valor por defecto)
5. **Rama de producción**: Worker → Settings → Build → Branch control → `main`.
6. **Secreto**: Worker → Settings → Variables and Secrets → `RESEND_API_KEY` (tipo **Secret**) con la API key creada en el paso 2.
7. **Dominio**: Worker → Settings → Domains & Routes → Add → Custom domain → `eminoli.site` (y `www.eminoli.site` si se quiere).

## Desarrollo local

```
npm run watch            # sitio estático con express (sin el formulario)
```

Para probar también el Worker y el formulario:

```
npm run build
echo RESEND_API_KEY=re_xxx > .dev.vars
npx wrangler dev         # wrangler = CLI de Cloudflare; npx lo descarga temporalmente
```

## Imágenes

El build no optimiza imágenes: las de `src/assets` ya están comprimidas (sin pérdida) y se copian tal cual a `dist/`. Antes de agregar una imagen nueva, comprimila (por ejemplo con https://squoosh.app).

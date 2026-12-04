# Guía de despliegue (Tercer Parcial · Visita 3)

Arquitectura: **MongoDB Atlas** (base de datos) ← **Render** (API Node/Express) ← **Netlify** (frontend React).
Todo en planes gratuitos.

## 1. Base de datos (MongoDB Atlas)
1. En Atlas: *Database Access* → crea un usuario con contraseña (ej. `lotificadora_user`).
2. *Network Access* → agrega `0.0.0.0/0` (Render cambia de IP).
3. *Connect → Drivers* → copia la cadena `mongodb+srv://...` y agrega el nombre de la base antes del `?`: `.../lotificadora?retryWrites=true&w=majority`.

## 2. Backend en Render
1. Sube el proyecto a GitHub (la carpeta `.env` **no** se sube: ya está en `.gitignore`).
2. Render → **New + → Blueprint** → elige el repositorio. Lee `render.yaml` y crea el servicio `lotificadora-api`.
3. Cuando lo pida, escribe:

    - `MONGO_URI` → la cadena de Atlas del paso 1.
    - `CLIENT_URL` → la dirección que tendrá tu frontend (ej. `https://lotificadora.netlify.app`). Si aún no la tienes, déjala y edítala después.
    - `JWT_SECRET` lo genera Render solo.

4. Al terminar, prueba `https://lotificadora-api.onrender.com/api/salud`. Debe responder `{"estado":"ok", ..., "baseDeDatos":"conectada"}`.
5. Crea el primer usuario Agente: Render → servicio → **Shell** y ejecuta
   `ADMIN_USER=admin ADMIN_PASS=UnaClaveSegura123 npm run seed`
   (en producción el seed **exige** `ADMIN_PASS`; no crea `admin123`).

> El plan gratis duerme tras 15 min sin uso: la primera petición puede tardar ~1 min. El frontend muestra un mensaje claro si esto ocurre.

## 3. Frontend en Netlify
1. Netlify → **Add new site → Import from Git** → mismo repositorio.
2. *Base directory*: `frontend` · *Build command*: `npm run build` · *Publish directory*: `dist` (ya viene en `netlify.toml`).
3. *Site settings → Environment variables*: `VITE_API_URL` = `https://lotificadora-api.onrender.com/api` (ver `frontend/.env.production.example`).
4. Deploy. Copia la URL final y ponla en `CLIENT_URL` de Render (sin barra al final). Render se reinicia solo.
5. Las rutas de React (`/login`, `/panel`, `/consulta`) funcionan al recargar gracias a `public/_redirects`.

## 4. Seguridad de producción incluida
- El servidor **no arranca** en producción si `JWT_SECRET` es débil o falta `CLIENT_URL` (`src/config/entorno.js`).
- CORS solo acepta el/los orígenes de `CLIENT_URL`.
- Cabeceras de seguridad, sin `X-Powered-By`, errores internos sin detalles, límite de intentos fallidos de login (10 por 15 min) y limpieza de operadores `$` (inyección NoSQL).
- Contraseñas con bcrypt; sesiones con JWT de 8 h.

## 5. Verificación posterior al despliegue
Con el sitio ya publicado, desde `backend`:
```
API_URL=https://lotificadora-api.onrender.com/api ADMIN_USER=admin ADMIN_PASS=UnaClaveSegura123 npm run probar
```
Corre las pruebas de extremo a extremo contra la API real y borra sus datos de prueba al terminar.

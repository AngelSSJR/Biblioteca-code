# Despliegue en Render (API + Frontend + MySQL externo)

Guía paso a paso para publicar el sistema **Biblioteca El Ferry** en
[Render](https://render.com). Render ofrece plan gratuito, pero **no
proporciona MySQL**, así que la base de datos debe vivir en un proveedor
externo (PlanetScale, Clever Cloud, Railway o cualquier host MySQL).

```
Frontend (Vite/React)  →  API (Node/Express)  →  MySQL externo
  biblioteca-ferry-web      biblioteca-ferry-api     (no en Render)
  (Static Site)             (Web Service)
```

---

## 1. Sube los cambios a los repositorios

El proyecto usa dos repos git:

| Repo | Contenido | Rama |
|------|-----------|------|
| `AngelSSJR/Biblioteca-code` | Backend (`biblioteca-backend/`) + `render.yaml` + SQL | `master` |
| `AngelSSJR/biblioteca-react` | Frontend | la que uses |

Sincroniza primero (los cambios de este trabajo aún no están publicados):

```bash
# Backend
cd /home/angel/Documentos/Biblioteca-code
git add biblioteca-backend bibliotecaCode1.0 render.yaml
git commit -m "Deploy: config Render + init-db"
git push origin master

# Frontend
cd /home/angel/Documentos/Biblioteca-code/biblioteca-react
git add -A
git commit -m "Deploy: usar VITE_API_URL en produccion"
git push origin master
```

---

## 2. Crea la base de datos MySQL externa

> **Opciones:** PlanetScale ya no ofrece plan gratis. La opción gratis más
> fiable en 2026 es **Aiven for MySQL** (sin tarjeta, 1 CPU/1 GB RAM/1 GB de
> almacenamiento, sin límite de tiempo). Alternativas: Clever Cloud, TiDB
> Cloud, Layerbase. Los pasos siguientes son para **Aiven**.

1. Entra en https://aiven.io y crea la cuenta (con email, o login de Google/GitHub).
2. Abre la **Console** → pulsa **"Create service"**.
3. En **Service type** elige **MySQL**.
4. Elige **Cloud provider** (cualquiera, ej. `AWS - Europe (Frankfurt)` o
   `Google Cloud - us-east1`). La **region** da igual, elige una cerca de ti.
5. En **Service plan** selecciona **Hobbyist (Free)**.
6. Ponle un **Service name** (ej. `biblioteca-ferry-db`) y pulsa **Create service**.
7. Espera 1–3 minutos a que el estado pase a **Running**.
8. Abre la pestaña **Overview** → en **Connection information** verás los
   datos que necesitas:
   - **Host** (ej. `mysql-xxxxxx-xxxx.a.aivencloud.com`)
   - **Port** (ej. `15235` — NO es 3306)
   - **User** (por defecto `avnadmin`)
   - **Password** (haz clic en *"Show"*)
   - **Default database** (`defaultdb`)
9. En Render, esas credenciales van así:
   - `DB_HOST` = el Host
   - `DB_PORT` = el Port (el que te dé Aiven, no 3306)
   - `DB_USER` = `avnadmin`
   - `DB_PASSWORD` = la Password
   - `DB_NAME` = `defaultdb` (o crea una propia en la pestaña **Databases**)

> Si al conectar falla por IP, entra en Aiven → pestaña **Connection / Users**
> y asegúrate de que el acceso **no esté restringido** (o añade `0.0.0.0/0`).

El esquema y los datos semilla se cargan **después** del primer deploy del
backend con el script `init-db.js` (paso 4). Los datos semilla incluyen el
admin: `juan@gmail.com` / `123456`.

---

## 3. Crea el Blueprint en Render

1. Ve a **Render Dashboard → New + → Blueprint**.
2. Pega el repo del backend: `https://github.com/AngelSSJR/Biblioteca-code`
   y conecta la cuenta GitHub.
3. Render leerá `render.yaml` y propondrá **dos servicios**:

| Servicio | Tipo | Desde |
|----------|------|-------|
| `biblioteca-ferry-api` | Web Service | repo `Biblioteca-code`, carpeta `biblioteca-backend` |
| `biblioteca-ferry-web` | Static Site | repo `biblioteca-react`, build `dist` |

4. Pulsa **Apply** y espera a que terminen ambos primeros deploys.

> Si durante la creación Render pide autorizar también el repo
> `biblioteca-react`, acepta (lo necesita para el Static Site).

---

## 4. Completa las variables de entorno

Tras crear los servicios, edita **Environment** de cada uno. Todas las
variables marcadas `sync: false` en `render.yaml` se crean vacías.

### a) Web Service `biblioteca-ferry-api`

| Variable | Valor |
|----------|-------|
| `NODE_ENV` | `production` (ya viene puesta) |
| `DB_HOST` | host de tu MySQL externo |
| `DB_PORT` | 3306 (o el que dé tu proveedor) |
| `DB_NAME` | nombre de la base (ej. `biblioteca_el_ferry`) |
| `DB_USER` | usuario de la base |
| `DB_PASSWORD` | contraseña de la base |
| `JWT_SECRET` | clave aleatoria larga (puede generarla Render) |
| `CORS_ORIGIN` | URL del frontend, ej. `https://biblioteca-ferry-web.onrender.com` |

Guarda el servicio → Render hará un redeploy.

### b) Static Site `biblioteca-ferry-web`

| Variable | Valor |
|----------|-------|
| `VITE_API_URL` | URL del backend, ej. `https://biblioteca-ferry-api.onrender.com` |

> ⚠️ **Importante:** `VITE_API_URL` se inyecta en el build de Vite. Si no la
> pones, el frontend compila igual pero intentará llamar `/api` sobre su
> propio dominio y todas las peticiones fallarán. Guárdala y espera el
> redeploy del Static Site.

---

## 5. Inicializa la base de datos

Una vez el Web Service esté **Live**:

1. Abre el panel de `biblioteca-ferry-api` → pestaña **Shell**.
2. Ejecuta:

```bash
node scripts/init-db.js
```

3. Deberías ver `Base de datos inicializada correctamente.` con las ~24
   sentencias OK (crea tablas + roles + admin + libros semilla).

En proveedores tipo PlanetScale (sin permisos de `CREATE DATABASE/USE`)
el script ya las omite automáticamente. En hosts que sí permiten crearlas
puedes ejecutarlo con `--keep-create-db`.

---

## 6. Verificación

- **Healthcheck del backend:** abre
  `https://biblioteca-ferry-api.onrender.com/api/health` → debe responder
  `{ "success": true, ... }`.
- **App completa:** abre el Static Site. Inicia sesión con
  `juan@gmail.com` / `123456`.
- **Docs Swagger:** `https://biblioteca-ferry-api.onrender.com/api-docs`.

---

## Notas del plan gratuito (Importante)

- El Web Service **se duerme** tras ~15 min sin tráfico; la primera petición
  tras despertar puede tardar 30–60 s (y a veces el healthcheck de Render
  marca el servicio como down mientras duerme — es normal).
- El Static Site no se duerme (es CDN estático).
- RAM/CPU del plan free son limitadas; los libros con portadas grandes en
  base64 pueden pesar varios MB — el límite del body de la API es 10 MB.

## Actualizaciones futuras

Cada vez que quieras desplegar cambios: empuja a los repos y en Render pulsa
**Manual Deploy** (o "Deploy latest commit") en cada servicio. El Blueprint
no se vuelve a ejecutar automáticamente a menos que edites `render.yaml`.

## Solución de problemas

| Síntoma | Causa probable | Fix |
|---------|----------------|-----|
| API responde pero la app no carga datos | `VITE_API_URL` vacía | Setea la variable y redeploy del Static Site |
| CORS error en consola | `CORS_ORIGIN` no coincide exactamente (protocolo, subdominio, `www`) | Copia la URL exacta del Static Site |
| `init-db` falla en una sentencia | Permisos limitados del provider | Revisa el mensaje; en PlanetScale corre las tablas vía su consola |
| 502 al despertar la API | Plan free dormido | Reintenta tras 30–60 s |
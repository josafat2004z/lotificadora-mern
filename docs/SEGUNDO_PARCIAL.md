# Segundo Parcial · Construcción e Integración
**Proyecto:** Lotificadora — Sistema de gestión con portal del cliente (MERN)
**Materia:** Desarrollo de Portales Web II · UNICAH

> Meta del parcial: que los procesos principales funcionen de extremo a extremo (interfaz → backend → datos → respuesta).
> Este documento muestra, visita por visita, **qué se pidió, dónde está hecho y cómo comprobarlo**.

**Áreas del proyecto**
- **Área de Empresa:** panel del personal (`/login` → `/panel`), con roles Agente, Vendedor y Cobrador.
- **Área de Clientes:** portal público (`/consulta` y `/portal/:codigo`) donde el cliente consulta su estado de cuenta y reporta pagos con comprobante.

---

## Visita 1 · Entorno Profesional y Datos

| Requisito | Cumplimiento | Dónde verlo |
|---|---|---|
| Estructura definitiva | Monorepo con `backend/` (API) y `frontend/` (interfaz), separados por capas | `README.md` (sección *Estructura del proyecto*) |
| Dependencias configuradas | Backend: express, mongoose, jsonwebtoken, bcryptjs, cors, dotenv, morgan, uuid. Frontend: react, react-router-dom, axios, vite | `backend/package.json`, `frontend/package.json` |
| Organización frontend/backend | Backend: `config/ models/ controllers/ routes/ middleware/ validaciones/ utils/`. Frontend: `api/ context/ components/ pages/ styles/` | `backend/src`, `frontend/src` |
| Modelo inicial de datos | 9 colecciones con relaciones y reglas | `docs/MODELO_DE_DATOS.md` (incluye diagrama) |
| Base de datos creada | MongoDB (local o Atlas), base `lotificadora`; usuario inicial con `npm run seed` | `backend/src/utils/seed.js` |
| Entidades principales | Proyecto, Manzana, Lote, Cliente, Contrato, Cuota, Pago, Usuario, Historial | `backend/src/models/` |
| Configuración de conexión | Variables en `.env` (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`); conexión en un solo módulo | `backend/.env.example`, `backend/src/config/db.js` |
| Endpoints definidos | Tabla completa de endpoints, roles y formatos | `docs/API.md` |

**Cómo mostrarlo:** abrir la estructura de carpetas, el diagrama de `docs/MODELO_DE_DATOS.md` y las colecciones creadas en MongoDB Atlas/Compass.

---

## Visita 2 · Backend y Primeras Operaciones

| Requisito | Cumplimiento | Dónde verlo |
|---|---|---|
| Backend funcionando | Servidor Express en el puerto 4000; `GET /api/salud` | `backend/src/server.js`, `app.js` |
| Conexión con la base de datos | Mongoose → MongoDB; el servidor no arranca si no conecta | `backend/src/config/db.js` |
| Primeros endpoints funcionales | CRUD de proyectos, manzanas, lotes, clientes, contratos, pagos y usuarios | `backend/src/routes/` |
| Registro y consulta de información | `POST` para crear, `GET` para listar, consultar por id y buscar | `docs/API.md` |
| Validaciones iniciales | Capa de validación en cada alta/edición (campos obligatorios, correo, teléfono, números positivos, valores permitidos, identificadores válidos) + reglas de negocio (lote disponible, prima ≤ precio) | `backend/src/middleware/validar.js`, `backend/src/validaciones/esquemas.js` |
| Pruebas de solicitudes y respuestas | (1) Script automático que envía solicitudes reales y verifica respuestas; (2) archivo `.http` para pruebas manuales; (3) pruebas unitarias de la lógica | `backend/test/probar-api.js`, `docs/pruebas/lotificadora.http`, `backend/test/*.test.js` |
| Formato estructurado de intercambio | JSON en todas las respuestas; errores con forma fija `{ mensaje, detalles }` (`detalles` lista cada error) y códigos HTTP correctos (400, 401, 403, 404, 409) | `backend/src/middleware/manejadorErrores.js`, `docs/API.md` |

**Cómo mostrarlo**
1. Con el backend corriendo: `npm run probar` (dentro de `backend`). Imprime cada solicitud con ✅/❌ y deja la base limpia.
2. `npm test` ejecuta las pruebas unitarias (20 pruebas).
3. En VS Code, abrir `docs/pruebas/lotificadora.http` y enviar solicitudes una a una (la 8 muestra un error 400 con detalles).

---

## Visita 3 · Desarrollo de Módulos Funcionales

**Área de Empresa (panel del personal)**
| Operación principal | Qué hace |
|---|---|
| Proyectos, manzanas y lotes | Crear, editar, eliminar y listar; un lote con contrato activo no se puede eliminar |
| Clientes | Alta, edición, búsqueda por nombre/identidad/teléfono/correo |
| Contratos | Al crearlo genera automáticamente el calendario de cuotas, marca el lote como Vendido y registra la prima |
| Pagos | Registro con reparto automático del excedente a las siguientes cuotas, edición/eliminación con reversión, recibo imprimible |
| **Validación de pagos del cliente** | El Agente revisa el comprobante y **confirma o rechaza** (con motivo) |
| Dashboard y avisos | Lotes por estado, contratos, recaudado, cuotas vencidas y **pagos por validar** (campana en el menú) |

**Área de Clientes (portal público)**
| Operación principal | Qué hace |
|---|---|
| Consulta del estado de cuenta | Por número de lote (con manzana si hace falta) o por link secreto del contrato; muestra etapa, saldo, próxima cuota e historial |
| **Realizar pago** | Formulario con monto, fecha, método, referencia y **comprobante** (JPG/PNG/PDF, máx. 3 MB) |
| **Historial con estados** | Cada pago se ve **Pendiente / Confirmado / Rechazado**; el pendiente no descuenta el saldo hasta que un Agente lo confirme |

**Usuarios, roles y permisos**
- Login con JWT; contraseñas cifradas con bcrypt; el hash nunca sale en la API.
- Roles: **Agente**, **Vendedor**, **Cobrador**. Solo el Agente administra usuarios y confirma/rechaza pagos (`backend/src/middleware/auth.js`). Matriz completa en `docs/API.md`.

**Validaciones correspondientes:** ver Visita 2; además, en el reporte de pagos del portal: monto mayor que cero y no mayor al saldo, fecha no futura, comprobante obligatorio con tipo y firma de archivo verificados, límite de 5 pagos pendientes por contrato y límite de intentos por IP.

**Cómo mostrarlo:** `npm run probar` cubre estos flujos (contrato → cuotas → pago → reporte del cliente → pendiente → confirmar/rechazar → roles).

---

## Visita 4 · Integración Frontend + Backend

| Requisito | Cumplimiento | Dónde verlo |
|---|---|---|
| Frontend consumiendo el backend | Cliente `axios` único con la dirección del API (`VITE_API_URL`) y el token de sesión en cada petición | `frontend/src/api/cliente.js` |
| Formularios enviando información real | Login, proyectos, lotes, clientes, contratos, pagos, usuarios y **Realizar pago** (con archivo) | `frontend/src/pages/`, `components/ReportarPago.jsx` |
| Información desde la base de datos | Listados, detalle de contrato, dashboard y portal se llenan con datos de MongoDB | `pages/admin/*.jsx`, `pages/portal/*.jsx` |
| Procesos principales integrados | Interfaz → API → MongoDB → respuesta en: contratos y cuotas, pagos y recibos, **pago del cliente → validación del agente → saldo actualizado** | ver *Demostración* |
| Navegación funcional | Rutas públicas (`/`, `/consulta`, `/portal/:codigo`, `/login`) y rutas protegidas del panel; si la sesión vence, vuelve al login | `frontend/src/App.jsx`, `context/AuthContext.jsx` |
| Manejo básico de errores | Los mensajes del backend (`mensaje` y `detalles`) se muestran en el formulario; confirmaciones antes de eliminar; estados de carga | formularios en `pages/` |
| Área de Empresa funcional | Panel completo con roles | `/panel` |
| Área de Clientes funcional | Consulta, reporte de pago y seguimiento por estado | `/consulta` |

### Demostración sugerida (5 minutos, de extremo a extremo)
1. **Iniciar sesión** como Agente (`admin` / `admin123`) → se entra al panel.
2. **Crear** proyecto → manzana → lote → cliente → **contrato**. Mostrar que se generaron las cuotas y que el lote quedó *Vendido*.
3. **Mostrar un error:** intentar crear un cliente con correo inválido y ver el mensaje de validación.
4. **Área de Clientes:** abrir `/consulta`, escribir el lote y ver el estado de cuenta.
5. Tocar **Realizar pago**, llenar el formulario y **subir un comprobante**. El historial muestra el pago **Pendiente** y el saldo **no cambia**.
6. Volver al panel como Agente: la **campana** muestra 1 pago por validar → *Pagos → Revisar* → ver el comprobante → **Confirmar**.
7. Recargar el portal del cliente: el pago ahora está **Confirmado** y el saldo bajó.
8. Repetir un pago y **Rechazarlo** con motivo; el cliente ve el motivo en su historial.
9. Entrar con un usuario **Cobrador**: no puede administrar usuarios ni confirmar pagos (error 403).

---

## Cómo ejecutar y probar

```bash
# Backend
cd backend
npm install
cp .env.example .env      # y poner MONGO_URI y JWT_SECRET
npm run seed              # crea el usuario admin / admin123
npm run dev               # API en http://localhost:4000

# Pruebas (con el backend corriendo, en otra terminal)
npm test                  # pruebas unitarias
npm run probar            # pruebas de solicitudes y respuestas de toda la API

# Frontend
cd ../frontend
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

# Documentación de la API REST

Base: `http://localhost:4000/api` · Formato: **JSON** en peticiones y respuestas · Autenticación: **JWT** en el encabezado
`Authorization: Bearer <token>` (el token se obtiene en `POST /auth/login`).

## Formato de las respuestas

| Situación | Código | Cuerpo |
|---|---|---|
| Consulta correcta | 200 | el recurso o una lista (`[...]`) |
| Creación correcta | 201 | el recurso creado |
| Datos inválidos | 400 | `{ "mensaje": "El nombre completo es obligatorio. ...", "detalles": ["El nombre completo es obligatorio.", "..."] }` (`mensaje` junta los errores para mostrarlos tal cual en el formulario) |
| Sin sesión / token inválido | 401 | `{ "mensaje": "No autorizado..." }` |
| Sin permiso para el rol | 403 | `{ "mensaje": "No tenés permiso para realizar esta acción." }` |
| No existe | 404 | `{ "mensaje": "... no encontrado." }` |
| Duplicado (clave única) | 409 | `{ "mensaje": "Ya existe un registro con ese ..." }` |
| Demasiados intentos (portal) | 429 | `{ "mensaje": "Demasiados intentos..." }` |

Las validaciones están en `backend/src/middleware/validar.js` y `backend/src/validaciones/esquemas.js`; los errores del
modelo y de la base de datos los traduce `middleware/manejadorErrores.js`.

## Roles y permisos

| Acción | Agente | Vendedor | Cobrador |
|---|:-:|:-:|:-:|
| Iniciar sesión, ver y registrar proyectos, lotes, clientes, contratos y pagos | ✅ | ✅ | ✅ |
| Administrar usuarios (`/usuarios`) | ✅ | ❌ | ❌ |
| Confirmar o rechazar pagos reportados por clientes | ✅ | ❌ | ❌ |

El portal del cliente (`/portal/*`) es público: no necesita cuenta.

## Endpoints

### Autenticación
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/login` | `{ nombreUsuario, contrasena }` → `{ token, usuario }` |
| GET | `/auth/perfil` | Datos del usuario con sesión |
| GET | `/salud` | Verifica que el servidor está arriba |

### Panel (Área de Empresa) — requieren token
Cada recurso tiene el mismo CRUD: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`.

| Recurso | Ruta base | Campos al crear |
|---|---|---|
| Proyectos | `/proyectos` | `nombre*`, `ubicacion`, `descripcion` |
| Manzanas | `/manzanas` | `proyecto*`, `nombre*` |
| Lotes | `/lotes` | `manzana*`, `numeroLote*`, `areaM2*`, `precio`, `estado` · filtros: `?manzana= &proyecto= &estado= &buscar=` |
| Clientes | `/clientes` | `nombreCompleto*`, `identidad`, `telefono`, `correo`, `direccion` · filtro: `?buscar=` |
| Contratos | `/contratos` | `cliente*`, `lote*`, `precioTotal*`, `prima`, `numeroCuotas*`, `valorCuota`, `frecuencia`, `fechaContrato`, `fechaPrimeraCuota*` |
| Usuarios (solo Agente) | `/usuarios` | `nombreUsuario*`, `nombreCompleto*`, `contrasena*`, `rol` |

`*` = obligatorio. `GET /contratos/:id` devuelve además las cuotas, los pagos, `totalPagado` y `saldo`.
Al crear un contrato el sistema genera las cuotas, marca el lote como `Vendido` y registra la prima como pago.

### Pagos — requieren token
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/pagos` | Lista con filtros `?buscar= &metodo= &desde= &hasta= &estado=Pendiente\|Confirmado\|Rechazado` |
| POST | `/pagos` | Registra un pago `{ contrato*, cuota, monto*, fecha, metodo, numeroRecibo, observacion }`; el excedente pasa a las siguientes cuotas |
| PUT / DELETE | `/pagos/:id` | Edita o elimina un pago (revierte la cuota). No aplica a pagos pendientes |
| POST | `/pagos/carga-inicial` | Marca como pagadas las primeras cuotas de clientes que ya venían pagando |
| GET | `/pagos/pendientes/resumen` | `{ cantidad, monto, masAntiguo }` para la campana de avisos |
| GET | `/pagos/:id/comprobante` | Devuelve el archivo (imagen/PDF) del comprobante |
| POST | `/pagos/:id/confirmar` | **Solo Agente.** Aplica el pago a las cuotas y lo marca Confirmado |
| POST | `/pagos/:id/rechazar` | **Solo Agente.** `{ motivo* }` → queda Rechazado |

### Dashboard — requieren token
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/dashboard/resumen` | Lotes por estado, contratos activos, total recaudado |
| GET | `/dashboard/notificaciones` | Cuotas vencidas, próximas a vencer y `pagosPorValidar` |

### Portal del cliente (Área de Clientes) — públicos
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/portal/buscar` | `{ numeroLote*, manzana }` → estado de cuenta. Si el número está en varias manzanas responde 409 con `requiereManzana` y la lista. Límite: 30 intentos/15 min por IP |
| GET | `/portal/:codigoPublico` | Estado de cuenta con el link secreto del contrato |
| POST | `/portal/pagos` | Reporta un pago identificando el lote `{ numeroLote*, manzana, monto*, fecha*, metodo*, referencia, observacion, comprobante* }` |
| POST | `/portal/:codigoPublico/pagos` | Igual, con el link secreto |

`comprobante` = `{ "nombre": "foto.jpg", "tipo": "image/jpeg", "base64": "..." }` (JPG, PNG o PDF, máximo 3 MB; se revisa la firma real del archivo).
El pago queda `Pendiente` y no cambia el saldo hasta que un Agente lo confirme. Máximo 5 pendientes por contrato.

## Ejemplos

**Login**
```http
POST /api/auth/login
Content-Type: application/json

{ "nombreUsuario": "admin", "contrasena": "admin123" }
```
```json
{ "token": "eyJhbGciOi...", "usuario": { "_id": "...", "nombreUsuario": "admin", "rol": "Agente" } }
```

**Error de validación**
```http
POST /api/clientes
Authorization: Bearer <token>

{ "nombreCompleto": "A", "correo": "no-es-correo" }
```
```json
{ "mensaje": "El nombre completo debe tener al menos 3 caracteres. El correo no es un correo válido.", "detalles": ["El nombre completo debe tener al menos 3 caracteres.", "El correo no es un correo válido."] }
```

**Reportar un pago desde el portal**
```http
POST /api/portal/<codigoPublico>/pagos

{ "monto": 4500, "fecha": "2026-11-12", "metodo": "Transferencia", "referencia": "88123",
  "comprobante": { "nombre": "comprobante.jpg", "tipo": "image/jpeg", "base64": "/9j/4AAQ..." } }
```
```json
{ "mensaje": "Recibimos tu pago. Un agente revisará el comprobante y lo confirmará pronto." }
```

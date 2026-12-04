# Plan de pruebas y correcciones (Tercer Parcial · Visita 3)

## 1. Pruebas automáticas
| Qué | Comando | Cobertura |
|---|---|---|
| Unitarias (sin base de datos) | `cd backend && npm test` | 34 pruebas: reparto de pagos, validaciones, seguridad, limitador de login, matriz de roles, manejo de errores |
| Extremo a extremo de la API | `cd backend && npm run probar` (backend corriendo) | 77 verificaciones: autenticación, CRUD, contratos y cuotas, pagos del portal, confirmación/rechazo, roles, seguridad |

## 2. Pruebas por tipo de usuario
| Acción | Agente | Vendedor | Cobrador | Cliente (portal público) |
|---|:--:|:--:|:--:|:--:|
| Iniciar sesión / ver panel y listados | ✔ | ✔ | ✔ | — |
| Crear/editar proyectos, manzanas, lotes | ✔ | 403 | 403 | — |
| Crear/editar clientes y contratos | ✔ | ✔ | 403 | — |
| Registrar un pago | ✔ | 403 | ✔ | — |
| Confirmar / rechazar pagos | ✔ | 403 | 403 | — |
| Eliminar cualquier registro | ✔ | 403 | 403 | — |
| Administrar usuarios | ✔ | 403 | 403 | — |
| Ver estado de cuenta y reportar pago | — | — | — | ✔ (con su enlace/lote + 5 dígitos) |

Además, la interfaz oculta los botones que el rol no puede usar y `/usuarios` muestra "Sin permiso" a quien no es Agente.

## 3. Pruebas responsive (manual, en el navegador: F12 → modo dispositivo)
Probar cada pantalla en **360×640 (celular)**, **768×1024 (tablet)** y **1366×768 (laptop)**:

| Pantalla | Qué verificar |
|---|---|
| Inicio / Consulta / Estado de cuenta (cliente) | Sin scroll horizontal; botón "Realizar pago" visible; modal de pago cabe en pantalla |
| Login | Formulario centrado y legible |
| Panel (Dashboard) | Tarjetas apiladas en celular |
| Proyectos, Lotes, Clientes, Contratos, Pagos | Tablas se desplazan de lado dentro de su tarjeta; botones tocables; filtros apilados |
| Menú lateral | En celular se abre con ☰ y se cierra al elegir opción |

El CSS incluye puntos de quiebre en 860 px y 560 px (`global.css`, `layout.css`, `login.css`, `estado.css`, `inicio.css`).

## 4. Seguridad básica revisada
| Riesgo | Medida |
|---|---|
| Contraseñas | bcrypt; el hash nunca se devuelve en la API |
| Acceso sin sesión / token falso | JWT obligatorio en rutas privadas (401) |
| Acceso por rol | Matriz centralizada `config/roles.js` + middleware (403) |
| Fuerza bruta en login | 10 fallos / 15 min por IP → 429 (los aciertos no cuentan) |
| Inyección NoSQL | Se eliminan claves `$…` y `a.b` de body, query y params |
| Datos inválidos | Validación en backend en cada endpoint (400 con detalle) y en formularios |
| Subida de comprobantes | Solo JPG/PNG/PDF ≤ 3 MB, verificación de firma real del archivo |
| Portal público | Límite de intentos; no expone datos de otros contratos |
| CORS / cabeceras | Solo `CLIENT_URL`; `nosniff`, `X-Frame-Options`, HSTS, sin `X-Powered-By` |
| Fugas de errores | En producción los errores 500 no muestran detalles internos |
| Secretos | `.env` fuera de Git; el servidor no arranca en producción con secreto débil |

## 5. Errores encontrados y corregidos en esta etapa
| # | Problema detectado | Corrección |
|---|---|---|
| 1 | Cualquier usuario con sesión (Vendedor/Cobrador) podía crear, editar y **eliminar** proyectos, lotes, clientes, contratos y pagos | Matriz de permisos por rol aplicada en todas las rutas + botones ocultos en la interfaz |
| 2 | Un login fallido recargaba la página y se perdía el mensaje de error | El interceptor solo redirige si había una sesión activa |
| 3 | Sin límite de intentos en el login | Limitador de fallos por IP |
| 4 | CORS abierto (`*`) si faltaba `CLIENT_URL` | En producción es obligatorio y se valida al arrancar |
| 5 | El seed creaba siempre `admin/admin123` | En producción exige `ADMIN_PASS` (mín. 8 caracteres) |
| 6 | JSON mal formado o cuerpo muy grande devolvían 500 | Ahora 400 y 413 con mensaje claro |
| 7 | Sin conexión al servidor la pantalla quedaba cargando/sin mensaje | Mensaje claro + tiempo máximo de espera de 30 s |
| 8 | Una ruta inexistente del frontend dejaba la pantalla en blanco; un fallo de pantalla rompía toda la app | Página 404 y `ErrorBoundary` |

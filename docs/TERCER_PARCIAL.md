# Tercer Parcial · Finalización, Pruebas y Despliegue

Proyecto: **Lotificadora (MERN)** · Materia: Desarrollo de Portales Web II · UNICAH

## Visita 1 · Integración completa
| Requisito | Cómo se cumple | Dónde |
|---|---|---|
| Módulos pendientes integrados | Proyectos, lotes, clientes, contratos/cuotas, pagos, usuarios, dashboard y portal del cliente, todos conectados front↔back | `frontend/src/pages`, `backend/src/routes` |
| Comunicación completa entre capas | React → axios (`api/cliente.js`) → Express → Mongoose → MongoDB Atlas | `docs/API.md` |
| Autenticación y autorización | JWT + roles Agente / Vendedor / Cobrador con matriz de permisos | `config/roles.js`, `middleware/permisos.js` |
| Procesos principales funcionales | Venta de lote → contrato → cuotas → pago (admin o portal) → confirmación del Agente → saldo | `docs/SEGUNDO_PARCIAL.md` |
| Validaciones front y back | Backend: `validar()` en cada endpoint; frontend: campos requeridos, tipos y mensajes | `middleware/validar.js` |
| Corrección de problemas de integración | 8 problemas corregidos (ver pruebas) | `docs/PRUEBAS_TERCER_PARCIAL.md` §5 |

## Visita 2 · Funcionalidades complementarias y optimización
| Requisito | Cómo se cumple |
|---|---|
| Funcionalidades pendientes | Pagos reportados por el cliente con comprobante y validación del Agente; notificaciones (campana + dashboard) |
| Mejoras de UX | Botón grande "Realizar pago", estados Pendiente/Confirmado/Rechazado con colores, recibos imprimibles, página 404 |
| Interfaces responsive | Menú lateral colapsable, tablas con desplazamiento, cuadrículas que se apilan (860 px / 560 px) |
| Estados, mensajes y errores | Mensajes de éxito/error en cada formulario; "cargando"; mensaje de servidor sin conexión; `ErrorBoundary`; "Sin permiso" |
| APIs/servicios | API REST propia documentada; MongoDB Atlas |
| Delivery / Root | No forman parte del alcance de este proyecto (el rol equivalente es *Agente*) |

## Visita 3 · Pruebas, correcciones y despliegue
| Requisito | Evidencia |
|---|---|
| Pruebas de procesos principales | `npm test` (34) y `npm run probar` (77) |
| Pruebas con distintos usuarios | Agente, Vendedor, Cobrador y Cliente público — tabla en `PRUEBAS_TERCER_PARCIAL.md` §2 |
| Pruebas responsive | Lista de verificación 360 / 768 / 1366 px — §3 |
| Corrección de errores | §5 |
| Seguridad básica | §4 |
| Datos y validaciones | Revisados en backend y formularios; pruebas de datos inválidos → 400 |
| Entorno de producción | `render.yaml`, `.env.production.example`, validación de entorno al arrancar |
| Despliegue | Frontend en Netlify (https://proyectolotificadora.netlify.app), API en Render (https://lotificadora-api.onrender.com) y base en MongoDB Atlas; guía en `docs/DESPLIEGUE.md`. `npm run probar` contra la API publicada: **77 de 77 correctas** (3 dic 2026) |

## Visita 4 · Producto final
Funcional ✔ · Integrado ✔ · Responsive ✔ · Módulos principales terminados ✔ · **Área de Empresa** (panel `/panel`) ✔ · **Área de Clientes** (portal `/consulta`, `/portal/:codigo`) ✔ · Base de datos MongoDB ✔ · Frontend y backend comunicados ✔ · Probado y corregido ✔ · **Desplegado**: frontend https://proyectolotificadora.netlify.app · API https://lotificadora-api.onrender.com/api/salud · Preparado para demostración (guion abajo).

## Guion de demostración (6 minutos)
1. **Área de Clientes** (celular o modo responsive): `/consulta` → número de lote + 5 dígitos → estado de cuenta → **Realizar pago** con comprobante.
2. **Área de Empresa** como **Agente**: la campana avisa del pago por validar → *Revisar* comprobante → **Confirmar** → cuota y saldo se actualizan.
3. Volver al portal del cliente: el pago aparece como **Confirmado**. Repetir con un pago y **Rechazar** con motivo.
4. Iniciar sesión como **Cobrador** (registra pagos, no ve Usuarios, no puede eliminar) y como **Vendedor** (crea clientes/contratos, no registra pagos).
5. Mostrar `/api/salud` en la URL pública y los resultados de `npm test` / `npm run probar`.

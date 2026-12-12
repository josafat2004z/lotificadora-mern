# Credenciales de prueba

**Sistema publicado:** https://proyectolotificadora.netlify.app  
**API:** https://lotificadora-api.onrender.com/api/salud  
**Repositorio:** https://github.com/josafat2004z/lotificadora-mern

> El servidor gratuito de Render se duerme tras 15 minutos sin uso. La primera consulta puede tardar hasta 1 minuto.

## Personal (Área de Empresa) — entrar por `/login`
| Rol | Usuario | Clave | Qué puede hacer |
|---|---|---|---|
| Agente | `agente.demo` | `Demo2026!` | Todo: estructura, clientes, contratos, pagos, validar pagos, eliminar, usuarios |
| Vendedor | `vendedor.demo` | `Demo2026!` | Ver todo; crear y editar clientes y contratos |
| Cobrador | `cobrador.demo` | `Demo2026!` | Ver todo; registrar pagos |

Estas cuentas se crean con `npm run seed:demo` (carpeta `backend`) y se pueden eliminar desde el módulo Usuarios.

## Cliente (Área de Clientes) — sin cuenta
- Entrar a `/consulta`, escribir **número de lote** (y manzana si hace falta) y los **últimos 5 dígitos de la identidad** del cliente, o
- usar el **enlace personal** del contrato: `/portal/<código>` (el Agente lo copia desde el detalle del contrato).

Datos de ejemplo para la demostración: `[lote]` · `[manzana]` · `[últimos 5 dígitos]`  *(completar con un contrato de prueba)*

## Pruebas automáticas
```
cd backend
npm test             # 34 pruebas unitarias
npm run probar       # 77 verificaciones de la API (usa API_URL para probar el sitio publicado)
```

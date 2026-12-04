# Modelo de datos (MongoDB + Mongoose)

Base de datos: `lotificadora` (se crea sola al guardar el primer dato; el usuario inicial se crea con `npm run seed`).
Los esquemas están en `backend/src/models/`. Todos llevan `createdAt` y `updatedAt` automáticos.

## Diagrama de relaciones

```mermaid
erDiagram
    PROYECTO ||--o{ MANZANA : "tiene"
    MANZANA  ||--o{ LOTE : "tiene"
    CLIENTE  ||--o{ CONTRATO : "firma"
    LOTE     ||--o{ CONTRATO : "se vende en"
    CONTRATO ||--o{ CUOTA : "genera"
    CONTRATO ||--o{ PAGO : "recibe"
    CUOTA    |o--o{ PAGO : "se cubre con"
    USUARIO  ||--o{ PAGO : "registra / revisa"
    USUARIO  ||--o{ HISTORIAL : "realiza"

    PROYECTO { string nombre string ubicacion string descripcion boolean activo }
    MANZANA  { ObjectId proyecto string nombre }
    LOTE     { ObjectId manzana string numeroLote number areaM2 number precio string estado }
    CLIENTE  { string nombreCompleto string identidad string telefono string correo string direccion }
    CONTRATO { string numeroContrato string codigoPublico ObjectId cliente ObjectId lote number precioTotal number prima number numeroCuotas number valorCuota string frecuencia string estado }
    CUOTA    { ObjectId contrato number numeroCuota number monto number montoPagado date fechaVencimiento string estado }
    PAGO     { ObjectId contrato ObjectId cuota number monto date fecha string metodo string estado string origen string referencia }
    USUARIO  { string nombreUsuario string nombreCompleto string contrasenaHash string rol boolean activo }
    HISTORIAL{ ObjectId usuario string tipoAccion string entidad string descripcion }
```

## Colecciones

### Proyecto
| Campo | Tipo | Reglas |
|---|---|---|
| nombre | String | obligatorio |
| ubicacion, descripcion | String | opcionales |
| activo | Boolean | por defecto `true` |

### Manzana
| Campo | Tipo | Reglas |
|---|---|---|
| proyecto | ObjectId → Proyecto | obligatorio |
| nombre | String | obligatorio. Índice único `(proyecto, nombre)` |

### Lote
| Campo | Tipo | Reglas |
|---|---|---|
| manzana | ObjectId → Manzana | obligatorio |
| numeroLote | String | obligatorio. Índice único `(manzana, numeroLote)` |
| areaM2 | Number | obligatorio, mayor que 0 |
| precio | Number | mínimo 0 |
| estado | String | `Disponible` (defecto), `Reservado`, `Vendido`, `EnMora`, `Bloqueado` |
| observaciones | String | opcional |

### Cliente
| Campo | Tipo | Reglas |
|---|---|---|
| nombreCompleto | String | obligatorio |
| identidad, telefono, direccion | String | opcionales (formato validado en la API) |
| correo | String | opcional, en minúsculas |
| activo | Boolean | por defecto `true` |

### Contrato
| Campo | Tipo | Reglas |
|---|---|---|
| numeroContrato | String | único, se genera solo (`CT-0001`, …) |
| codigoPublico | String (UUID v4) | único. Es la llave secreta del link del portal |
| cliente, lote | ObjectId | obligatorios |
| precioTotal | Number | obligatorio |
| prima | Number | por defecto 0; no puede superar el precio |
| numeroCuotas, valorCuota | Number | obligatorios |
| frecuencia | String | `Semanal`, `Quincenal`, `Mensual` (defecto) |
| fechaContrato, fechaPrimeraCuota | Date | obligatorias |
| estado | String | `Activo` (defecto), `EnMora`, `Finalizado`, `Cancelado` |

### Cuota
Se genera automáticamente al crear el contrato (una por cada cuota del calendario).
| Campo | Tipo | Reglas |
|---|---|---|
| contrato | ObjectId | obligatorio |
| numeroCuota | Number | índice único `(contrato, numeroCuota)` |
| monto, montoPagado | Number | `montoPagado` empieza en 0 |
| fechaVencimiento | Date | obligatoria |
| estado | String | `Pendiente`, `Parcial`, `Pagada`, `Vencida` |
| saldo | virtual | `monto - montoPagado` |

### Pago
| Campo | Tipo | Reglas |
|---|---|---|
| contrato | ObjectId | obligatorio |
| cuota | ObjectId o `null` | `null` = prima o abono general (o pago aún pendiente de revisión) |
| monto | Number | mínimo 0.01 |
| fecha | Date | por defecto, ahora |
| metodo | String | `Efectivo`, `Transferencia`, `Deposito`, `Cheque`, `Otro` |
| numeroRecibo, observacion | String | opcionales |
| **estado** | String | `Pendiente`, `Confirmado` (defecto), `Rechazado`. Solo los confirmados suman al saldo |
| **origen** | String | `Agente` (lo registró el personal) o `Cliente` (lo reportó desde el portal) |
| referencia | String | N.º de transferencia/depósito |
| comprobante | `{ nombre, tipo, tamano, datos(Buffer) }` | imagen JPG/PNG o PDF de hasta 3 MB. `datos` no se incluye en las consultas normales |
| cuotaSolicitada | ObjectId | cuota a la que el cliente dice abonar |
| motivoRechazo | String | lo ve el cliente |
| revisadoPor, fechaRevision | ObjectId / Date | quién y cuándo confirmó o rechazó |
| registradoPor | ObjectId → Usuario | quién lo registró |

### Usuario
| Campo | Tipo | Reglas |
|---|---|---|
| nombreUsuario | String | obligatorio, único |
| nombreCompleto | String | obligatorio |
| contrasenaHash | String | contraseña cifrada con bcrypt; nunca se devuelve en la API |
| rol | String | `Agente`, `Vendedor` (defecto), `Cobrador` |
| activo | Boolean | por defecto `true` |

### Historial
Bitácora de acciones importantes (crear/editar/eliminar contratos y pagos, pagos reportados, confirmados y rechazados).
Campos: `usuario`, `tipoAccion`, `entidad`, `entidadId`, `descripcion`, `fecha`.

## Reglas de integridad que aplica el sistema
- Un lote solo se puede vender si está `Disponible`; al crear el contrato pasa a `Vendido`.
- Si un contrato ya tiene pagos, no se pueden cambiar sus condiciones financieras.
- Si un pago supera el saldo de su cuota, el excedente se reparte entre las siguientes cuotas.
- Un pago reportado por el cliente **no modifica cuotas ni saldos** hasta que un Agente lo confirma.
- No se puede eliminar un lote con contrato activo.

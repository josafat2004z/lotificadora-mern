// Esquemas de validación de cada módulo (ver middleware/validar.js)

const METODOS = ['Efectivo', 'Transferencia', 'Deposito', 'Cheque', 'Otro'];

const proyecto = {
  nombre: { requerido: true, min: 2, max: 100, etiqueta: 'El nombre del proyecto' },
  ubicacion: { max: 200, etiqueta: 'La ubicación' },
  descripcion: { max: 500, etiqueta: 'La descripción' },
};

const manzana = {
  proyecto: { tipo: 'mongoId', requerido: true, etiqueta: 'El proyecto' },
  nombre: { requerido: true, max: 40, etiqueta: 'El nombre de la manzana' },
};

const lote = {
  manzana: { tipo: 'mongoId', requerido: true, etiqueta: 'La manzana' },
  numeroLote: { requerido: true, max: 20, etiqueta: 'El número de lote' },
  areaM2: { tipo: 'numero', requerido: true, min: 0, minExclusivo: true, etiqueta: 'El área (m²)' },
  precio: { tipo: 'numero', min: 0, etiqueta: 'El precio' },
  estado: { enum: ['Disponible', 'Reservado', 'Vendido', 'EnMora', 'Bloqueado'], etiqueta: 'El estado' },
};

const cliente = {
  nombreCompleto: { requerido: true, min: 3, max: 120, etiqueta: 'El nombre completo' },
  identidad: {
    patron: /^[0-9-]{8,20}$/,
    mensajePatron: 'La identidad solo puede llevar números y guiones (8 a 20 caracteres).',
  },
  telefono: {
    patron: /^[0-9+\-\s()]{7,20}$/,
    mensajePatron: 'El teléfono solo puede llevar números, espacios, + y guiones (7 a 20 caracteres).',
  },
  correo: { tipo: 'email', etiqueta: 'El correo' },
  direccion: { max: 250, etiqueta: 'La dirección' },
};

const contrato = {
  cliente: { tipo: 'mongoId', requerido: true, etiqueta: 'El cliente' },
  lote: { tipo: 'mongoId', requerido: true, etiqueta: 'El lote' },
  precioTotal: { tipo: 'numero', requerido: true, min: 0, minExclusivo: true, etiqueta: 'El precio total' },
  prima: { tipo: 'numero', min: 0, etiqueta: 'La prima' },
  numeroCuotas: { tipo: 'entero', requerido: true, min: 1, max: 360, etiqueta: 'El número de cuotas' },
  valorCuota: { tipo: 'numero', min: 0, etiqueta: 'El valor de la cuota' },
  frecuencia: { enum: ['Semanal', 'Quincenal', 'Mensual'], etiqueta: 'La frecuencia' },
  fechaContrato: { tipo: 'fecha', etiqueta: 'La fecha del contrato' },
  fechaPrimeraCuota: { tipo: 'fecha', requerido: true, etiqueta: 'La fecha de la primera cuota' },
};

// Regla entre campos: la prima no puede superar el precio total
const contratoExtra = (b) => {
  if (b.prima !== undefined && b.precioTotal !== undefined && Number(b.prima) > Number(b.precioTotal)) {
    return 'La prima no puede ser mayor que el precio total.';
  }
  return null;
};

const pago = {
  contrato: { tipo: 'mongoId', requerido: true, etiqueta: 'El contrato' },
  cuota: { tipo: 'mongoId', etiqueta: 'La cuota' },
  monto: { tipo: 'numero', requerido: true, min: 0, minExclusivo: true, etiqueta: 'El monto' },
  fecha: { tipo: 'fecha', etiqueta: 'La fecha' },
  metodo: { enum: METODOS, etiqueta: 'El método de pago' },
  numeroRecibo: { max: 40, etiqueta: 'El número de recibo' },
  observacion: { max: 300, etiqueta: 'La observación' },
};

const usuario = {
  nombreUsuario: {
    requerido: true, min: 3, max: 30, patron: /^[A-Za-z0-9._-]+$/,
    mensajePatron: 'El usuario solo puede llevar letras, números, punto, guion y guion bajo.',
    etiqueta: 'El usuario',
  },
  nombreCompleto: { requerido: true, min: 3, max: 120, etiqueta: 'El nombre completo' },
  contrasena: { requerido: true, min: 6, max: 100, etiqueta: 'La contraseña' },
  rol: { enum: ['Agente', 'Vendedor', 'Cobrador'], etiqueta: 'El rol' },
  activo: { tipo: 'booleano', etiqueta: 'El estado activo' },
};

const login = {
  nombreUsuario: { requerido: true, etiqueta: 'El usuario' },
  contrasena: { requerido: true, etiqueta: 'La contraseña' },
};

const rechazo = {
  motivo: { requerido: true, min: 3, max: 300, etiqueta: 'El motivo del rechazo' },
};

module.exports = { proyecto, manzana, lote, cliente, contrato, contratoExtra, pago, usuario, login, rechazo, METODOS };

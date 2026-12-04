const mongoose = require('mongoose');

const pagoSchema = new mongoose.Schema(
  {
    contrato: { type: mongoose.Schema.Types.ObjectId, ref: 'Contrato', required: true },
    cuota: { type: mongoose.Schema.Types.ObjectId, ref: 'Cuota', default: null }, // null = abono general / prima
    monto: { type: Number, required: true, min: 0.01 },
    fecha: { type: Date, required: true, default: Date.now },
    metodo: {
      type: String,
      enum: ['Efectivo', 'Transferencia', 'Deposito', 'Cheque', 'Otro'],
      default: 'Efectivo',
    },
    numeroRecibo: { type: String, trim: true },
    observacion: { type: String, trim: true },
    registradoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },

    // --- Pagos reportados por el cliente desde el portal ---
    // Los pagos anteriores a esta función no tienen 'estado' y se consideran Confirmados.
    estado: { type: String, enum: ['Pendiente', 'Confirmado', 'Rechazado'], default: 'Confirmado' },
    origen: { type: String, enum: ['Agente', 'Cliente'], default: 'Agente' },
    cuotaSolicitada: { type: mongoose.Schema.Types.ObjectId, ref: 'Cuota', default: null }, // cuota a la que el cliente dice abonar
    referencia: { type: String, trim: true }, // N° de transferencia / depósito
    comprobante: {
      nombre: String,
      tipo: String,
      tamano: Number,
      datos: { type: Buffer, select: false }, // no se envía en los listados
    },
    motivoRechazo: { type: String, trim: true },
    revisadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },
    fechaRevision: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pago', pagoSchema);

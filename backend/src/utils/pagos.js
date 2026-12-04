// Funciones puras (sin base de datos) del flujo de pagos, para poder probarlas solas.

const TIPOS_COMPROBANTE = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_COMPROBANTE_BYTES = 3 * 1024 * 1024; // 3 MB ya decodificado

// Filtro de Mongo: cuenta como "pago real" todo lo que no esté Pendiente ni Rechazado
// (los pagos viejos no tienen el campo 'estado').
const SOLO_CONFIRMADOS = { estado: { $nin: ['Pendiente', 'Rechazado'] } };

const redondear = (n) => Math.round(n * 100) / 100;

// Valida y decodifica un comprobante enviado como { nombre, tipo, base64 }.
// Devuelve { ok, error, comprobante }.
function validarComprobante(c) {
  if (!c || typeof c.base64 !== 'string' || !c.base64) {
    return { ok: false, error: 'Adjunta el comprobante de pago (foto o PDF).' };
  }
  if (!TIPOS_COMPROBANTE.includes(c.tipo)) {
    return { ok: false, error: 'El comprobante debe ser una imagen JPG/PNG o un PDF.' };
  }
  const limpio = c.base64.replace(/^data:[^;]+;base64,/, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(limpio)) {
    return { ok: false, error: 'El archivo del comprobante no es válido.' };
  }
  const datos = Buffer.from(limpio, 'base64');
  if (datos.length === 0) return { ok: false, error: 'El comprobante está vacío.' };
  if (datos.length > MAX_COMPROBANTE_BYTES) {
    return { ok: false, error: 'El comprobante pesa más de 3 MB.' };
  }
  // Se revisa la firma del archivo para que el tipo declarado sea real
  const inicio = datos.subarray(0, 4);
  const firmas = {
    'image/jpeg': () => inicio[0] === 0xff && inicio[1] === 0xd8,
    'image/png': () => inicio[0] === 0x89 && inicio[1] === 0x50 && inicio[2] === 0x4e && inicio[3] === 0x47,
    'application/pdf': () => inicio.toString('latin1') === '%PDF',
  };
  if (!firmas[c.tipo]()) return { ok: false, error: 'El contenido del archivo no coincide con su tipo.' };

  return {
    ok: true,
    comprobante: {
      nombre: String(c.nombre || 'comprobante').slice(0, 120),
      tipo: c.tipo,
      tamano: datos.length,
      datos,
    },
  };
}

// Reparte un monto entre cuotas ordenadas (ya filtradas desde la cuota inicial).
// Devuelve { aplicaciones: [{ cuotaId, numeroCuota, monto }], sobrante }.
function repartirMonto(cuotas, monto) {
  let restante = redondear(monto);
  const aplicaciones = [];
  for (const c of cuotas) {
    if (restante <= 0) break;
    const saldo = redondear(c.monto - c.montoPagado);
    if (saldo <= 0) continue;
    const aplicado = Math.min(restante, saldo);
    aplicaciones.push({ cuotaId: c._id, numeroCuota: c.numeroCuota, monto: redondear(aplicado) });
    restante = redondear(restante - aplicado);
  }
  return { aplicaciones, sobrante: restante };
}

// Valida los datos de un pago reportado por el cliente. Devuelve mensaje de error o null.
function validarReporte({ monto, fecha, metodo }, saldo, ahora = new Date()) {
  if (!(monto > 0)) return 'Indica un monto mayor a cero.';
  if (monto > saldo + 0.009) return 'El monto no puede ser mayor al saldo pendiente de tu lote.';
  const f = new Date(fecha);
  if (!fecha || isNaN(f)) return 'Indica la fecha del pago.';
  if (f.getTime() > ahora.getTime() + 24 * 3600 * 1000) return 'La fecha del pago no puede ser futura.';
  if (!['Transferencia', 'Deposito', 'Efectivo', 'Cheque', 'Otro'].includes(metodo)) return 'Método de pago no válido.';
  return null;
}

module.exports = { SOLO_CONFIRMADOS, validarComprobante, repartirMonto, validarReporte, TIPOS_COMPROBANTE, MAX_COMPROBANTE_BYTES };

const Contrato = require('../models/Contrato');
const Cuota = require('../models/Cuota');
const Pago = require('../models/Pago');
const Lote = require('../models/Lote');
const Historial = require('../models/Historial');
const { validarComprobante, validarReporte } = require('../utils/pagos');

// Arma el estado de cuenta (versión sanitizada, apta para el público) de un contrato.
// Lo comparten las dos formas de entrar al portal: el link con código y la búsqueda por lote.
async function armarEstadoCuenta(contrato) {
  const cuotas = await Cuota.find({ contrato: contrato._id }).sort({ numeroCuota: 1 });
  const pagos = await Pago.find({ contrato: contrato._id }).sort({ fecha: 1, createdAt: 1 }); // sin comprobante.datos (select:false)

  const estadoDe = (p) => p.estado || 'Confirmado';
  const confirmados = pagos.filter((p) => estadoDe(p) === 'Confirmado');
  const pendientes = pagos.filter((p) => estadoDe(p) === 'Pendiente');
  const totalPagado = confirmados.reduce((acc, p) => acc + p.monto, 0);
  const saldo = Math.max(0, contrato.precioTotal - totalPagado);
  const cuotasPagadas = cuotas.filter((c) => c.estado === 'Pagada').length;
  const proximaCuota = cuotas.find((c) => c.estado !== 'Pagada') || null;

  // No exponemos nada del cliente que no necesite para identificarse:
  // nada de identidad, correo ni datos de otros clientes.
  return {
    proyecto: contrato.lote?.manzana?.proyecto?.nombre,
    manzana: contrato.lote?.manzana?.nombre,
    numeroLote: contrato.lote?.numeroLote,
    areaM2: contrato.lote?.areaM2,
    numeroContrato: contrato.numeroContrato,
    fechaContrato: contrato.fechaContrato,
    estadoContrato: contrato.estado,

    precioTotal: contrato.precioTotal,
    prima: contrato.prima,
    totalPagado,
    saldo,

    numeroCuotas: contrato.numeroCuotas,
    cuotasPagadas,
    valorCuota: contrato.valorCuota,
    frecuencia: contrato.frecuencia,

    proximaCuota: proximaCuota
      ? { numero: proximaCuota.numeroCuota, fechaVencimiento: proximaCuota.fechaVencimiento, monto: proximaCuota.monto, saldo: proximaCuota.monto - proximaCuota.montoPagado }
      : null,

    // Incluye los pagos reportados por el cliente con su estado (Pendiente / Confirmado / Rechazado)
    pagosPendientes: pendientes.length,
    montoPendiente: pendientes.reduce((acc, p) => acc + p.monto, 0),
    historialPagos: pagos.map((p) => ({
      id: p._id,
      fecha: p.fecha,
      monto: p.monto,
      metodo: p.metodo,
      estado: estadoDe(p),
      origen: p.origen || 'Agente',
      referencia: p.referencia,
      motivoRechazo: estadoDe(p) === 'Rechazado' ? p.motivoRechazo : undefined,
      reportadoEl: p.origen === 'Cliente' ? p.createdAt : undefined,
    })),
  };
}

const POPULATE_LOTE = {
  path: 'lote',
  populate: { path: 'manzana', populate: { path: 'proyecto' } },
};

// GET /api/portal/:codigoPublico — endpoint PÚBLICO, sin login (link secreto con UUID).
async function obtenerEstadoCuenta(req, res, next) {
  try {
    const contrato = await Contrato.findOne({ codigoPublico: req.params.codigoPublico }).populate(POPULATE_LOTE);
    if (!contrato) {
      return res.status(404).json({ mensaje: 'No encontramos ningún contrato con ese enlace.' });
    }
    res.json(await armarEstadoCuenta(contrato));
  } catch (error) {
    next(error);
  }
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// POST /api/portal/buscar — endpoint PÚBLICO: el cliente escribe su número de lote.
// Body: { numeroLote, manzana? }
// El número de lote solo es único dentro de una manzana, así que si el mismo número
// existe en varias manzanas con contrato, se pide también la manzana (sin revelar
// nada más que los nombres de manzana).
async function buscarPorLote(req, res, next) {
  try {
    const numeroLote = String(req.body.numeroLote || '').trim();
    const manzana = String(req.body.manzana || '').trim();

    if (!numeroLote) {
      return res.status(400).json({ mensaje: 'Escribe el número de tu lote.' });
    }

    const NO_ENCONTRADO = { mensaje: 'No encontramos un contrato activo para ese lote. Revisa el número o contáctanos.' };

    const lotes = await Lote.find({ numeroLote: new RegExp(`^${escaparRegex(numeroLote)}$`, 'i') }).populate('manzana');
    if (lotes.length === 0) return res.status(404).json(NO_ENCONTRADO);

    // Solo contratos vigentes: un lote puede tener contratos cancelados anteriores.
    let contratos = await Contrato.find({
      lote: { $in: lotes.map((l) => l._id) },
      estado: { $in: ['Activo', 'EnMora', 'Finalizado'] },
    }).populate(POPULATE_LOTE);

    if (manzana) {
      contratos = contratos.filter((c) => c.lote?.manzana?.nombre?.toLowerCase() === manzana.toLowerCase());
    }

    if (contratos.length === 0) return res.status(404).json(NO_ENCONTRADO);

    if (contratos.length > 1) {
      return res.status(409).json({
        requiereManzana: true,
        mensaje: 'Hay más de un lote con ese número. Indica también tu manzana.',
        manzanas: [...new Set(contratos.map((c) => c.lote.manzana.nombre))].sort(),
      });
    }

    res.json(await armarEstadoCuenta(contratos[0]));
  } catch (error) {
    next(error);
  }
}

const MAX_PENDIENTES = 5;

// Registra un pago reportado por el cliente. Queda 'Pendiente' hasta que un agente
// revise el comprobante; mientras tanto NO modifica cuotas ni saldos.
async function registrarReporte(contrato, body) {
  if (!['Activo', 'EnMora'].includes(contrato.estado)) {
    return { status: 400, cuerpo: { mensaje: 'Este contrato no admite pagos en línea.' } };
  }

  const confirmados = await Pago.find({ contrato: contrato._id, estado: { $nin: ['Pendiente', 'Rechazado'] } }).select('monto');
  const pendientes = await Pago.countDocuments({ contrato: contrato._id, estado: 'Pendiente' });
  const saldo = contrato.precioTotal - confirmados.reduce((acc, p) => acc + p.monto, 0);

  if (pendientes >= MAX_PENDIENTES) {
    return { status: 429, cuerpo: { mensaje: `Ya tienes ${MAX_PENDIENTES} pagos esperando revisión. Espera a que el agente los confirme.` } };
  }

  const monto = Number(body.monto);
  const errorDatos = validarReporte({ monto, fecha: body.fecha, metodo: body.metodo }, saldo);
  if (errorDatos) return { status: 400, cuerpo: { mensaje: errorDatos } };

  const archivo = validarComprobante(body.comprobante);
  if (!archivo.ok) return { status: 400, cuerpo: { mensaje: archivo.error } };

  const proxima = await Cuota.findOne({ contrato: contrato._id, estado: { $ne: 'Pagada' } }).sort({ numeroCuota: 1 });

  const pago = await Pago.create({
    contrato: contrato._id,
    cuota: null, // se asigna al confirmar
    cuotaSolicitada: proxima?._id || null,
    monto: Math.round(monto * 100) / 100,
    fecha: new Date(body.fecha),
    metodo: body.metodo,
    referencia: String(body.referencia || '').trim().slice(0, 60) || undefined,
    observacion: String(body.observacion || '').trim().slice(0, 300) || undefined,
    estado: 'Pendiente',
    origen: 'Cliente',
    comprobante: archivo.comprobante,
  });

  await Historial.create({
    tipoAccion: 'PagoReportado',
    entidad: 'Pago',
    entidadId: pago._id,
    descripcion: `El cliente reportó un pago de L. ${pago.monto.toFixed(2)} del contrato ${contrato.numeroContrato} (pendiente de revisión).`,
  });

  return { status: 201, cuerpo: { mensaje: 'Recibimos tu pago. Un agente revisará el comprobante y lo confirmará pronto.' } };
}

// POST /api/portal/:codigoPublico/pagos — público, con el link secreto
async function reportarPagoPorCodigo(req, res, next) {
  try {
    const contrato = await Contrato.findOne({ codigoPublico: req.params.codigoPublico }).populate(POPULATE_LOTE);
    if (!contrato) return res.status(404).json({ mensaje: 'No encontramos ningún contrato con ese enlace.' });
    const r = await registrarReporte(contrato, req.body || {});
    res.status(r.status).json(r.cuerpo);
  } catch (error) {
    next(error);
  }
}

// POST /api/portal/pagos — público, identificando el lote como en /buscar
// Body: { numeroLote, manzana?, ...datos del pago }
async function reportarPagoPorLote(req, res, next) {
  try {
    const numeroLote = String(req.body?.numeroLote || '').trim();
    const manzana = String(req.body?.manzana || '').trim();
    if (!numeroLote) return res.status(400).json({ mensaje: 'Falta el número de lote.' });

    const lotes = await Lote.find({ numeroLote: new RegExp(`^${escaparRegex(numeroLote)}$`, 'i') }).populate('manzana');
    let contratos = await Contrato.find({
      lote: { $in: lotes.map((l) => l._id) },
      estado: { $in: ['Activo', 'EnMora', 'Finalizado'] },
    }).populate(POPULATE_LOTE);
    if (manzana) contratos = contratos.filter((c) => c.lote?.manzana?.nombre?.toLowerCase() === manzana.toLowerCase());

    if (contratos.length !== 1) {
      return res.status(404).json({ mensaje: 'No pudimos identificar tu lote. Vuelve a consultar e inténtalo otra vez.' });
    }
    const r = await registrarReporte(contratos[0], req.body);
    res.status(r.status).json(r.cuerpo);
  } catch (error) {
    next(error);
  }
}

module.exports = { obtenerEstadoCuenta, buscarPorLote, reportarPagoPorCodigo, reportarPagoPorLote };

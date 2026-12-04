const express = require('express');
const { obtenerEstadoCuenta, buscarPorLote, reportarPagoPorCodigo, reportarPagoPorLote } = require('../controllers/portalController');
const limitarIntentos = require('../middleware/limitarIntentos');

const router = express.Router();

// Públicas, SIN protegerRuta. Dos formas de entrar:
//  1) POST /buscar  -> el cliente escribe su número de lote (con límite de intentos)
//  2) GET /:codigo  -> link secreto (UUID) que comparte el administrador
router.post('/buscar', limitarIntentos(), buscarPorLote);
router.get('/:codigoPublico', obtenerEstadoCuenta);

// Reportar un pago con comprobante (queda Pendiente hasta que un agente lo confirme).
// Límite más estricto: son escrituras y suben archivos.
router.post('/pagos', limitarIntentos({ maximo: 10 }), reportarPagoPorLote);
router.post('/:codigoPublico/pagos', limitarIntentos({ maximo: 10 }), reportarPagoPorCodigo);

module.exports = router;

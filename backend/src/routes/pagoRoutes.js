const express = require('express');
const controlador = require('../controllers/pagoController');
const { protegerRuta, permitirRoles } = require('../middleware/auth');
const { validar, validarId } = require('../middleware/validar');
const esquemas = require('../validaciones/esquemas');

const { SOLO_AGENTE, AGENTE_O_VENDEDOR, AGENTE_O_COBRADOR } = require('../middleware/permisos');

const router = express.Router();
router.use(protegerRuta);

router.get('/', controlador.listar);
router.get('/pendientes/resumen', controlador.resumenPendientes);
router.get('/:id/comprobante', validarId(), controlador.comprobante);
router.get('/:id', validarId(), controlador.obtenerPorId);
router.post('/', AGENTE_O_COBRADOR, validar(esquemas.pago), controlador.registrar);
router.post('/carga-inicial', SOLO_AGENTE, controlador.cargaInicial);
// Solo el Agente decide si un pago reportado es real
router.post('/:id/confirmar', SOLO_AGENTE, validarId(), controlador.confirmar);
router.post('/:id/rechazar', SOLO_AGENTE, validarId(), validar(esquemas.rechazo), controlador.rechazar);
router.put('/:id', SOLO_AGENTE, validarId(), validar(esquemas.pago, { parcial: true }), controlador.actualizar);
router.delete('/:id', SOLO_AGENTE, validarId(), controlador.eliminar);

module.exports = router;

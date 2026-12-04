const express = require('express');
const controlador = require('../controllers/clienteController');
const { validar, validarId } = require('../middleware/validar');
const esquemas = require('../validaciones/esquemas');
const { protegerRuta } = require('../middleware/auth');

const { SOLO_AGENTE, AGENTE_O_VENDEDOR, AGENTE_O_COBRADOR } = require('../middleware/permisos');

const router = express.Router();
router.use(protegerRuta);

router.get('/', controlador.listar);
router.get('/:id', validarId(), controlador.obtenerPorId);
router.post('/', AGENTE_O_VENDEDOR, validar(esquemas.cliente), controlador.crear);
router.put('/:id', AGENTE_O_VENDEDOR, validarId(), validar(esquemas.cliente, { parcial: true }), controlador.actualizar);
router.delete('/:id', SOLO_AGENTE, validarId(), controlador.eliminar);

module.exports = router;

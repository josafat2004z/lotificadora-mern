const express = require('express');
const controlador = require('../controllers/loteController');
const { validar, validarId } = require('../middleware/validar');
const esquemas = require('../validaciones/esquemas');
const { protegerRuta } = require('../middleware/auth');

const { SOLO_AGENTE, AGENTE_O_VENDEDOR, AGENTE_O_COBRADOR } = require('../middleware/permisos');

const router = express.Router();
router.use(protegerRuta);

router.get('/', controlador.listar);
router.get('/:id', validarId(), controlador.obtenerPorId);
router.post('/', SOLO_AGENTE, validar(esquemas.lote), controlador.crear);
router.put('/:id', SOLO_AGENTE, validarId(), validar(esquemas.lote, { parcial: true }), controlador.actualizar);
router.delete('/:id', SOLO_AGENTE, validarId(), controlador.eliminar);

module.exports = router;

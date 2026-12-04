const express = require('express');
const controlador = require('../controllers/usuarioController');
const { protegerRuta, permitirRoles } = require('../middleware/auth');
const { validar, validarId } = require('../middleware/validar');
const esquemas = require('../validaciones/esquemas');

const router = express.Router();
router.use(protegerRuta, permitirRoles('Agente'));

router.get('/', controlador.listar);
router.post('/', validar(esquemas.usuario), controlador.crear);
router.put('/:id', validarId(), validar(esquemas.usuario, { parcial: true }), controlador.actualizar);
router.delete('/:id', validarId(), controlador.eliminar);

module.exports = router;

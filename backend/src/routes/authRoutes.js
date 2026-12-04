const express = require('express');
const { login, perfil } = require('../controllers/authController');
const { protegerRuta } = require('../middleware/auth');
const { validar } = require('../middleware/validar');
const esquemas = require('../validaciones/esquemas');

const router = express.Router();

router.post('/login', validar(esquemas.login), login);
router.get('/perfil', protegerRuta, perfil);

module.exports = router;

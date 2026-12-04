// Middlewares de autorización por rol; la matriz vive en config/roles.js
//
//  Recurso                      Agente  Vendedor  Cobrador
//  Consultar (GET)                 ✔       ✔         ✔
//  Proyectos/manzanas/lotes        ✔       ✘         ✘
//  Clientes y contratos            ✔       ✔         ✘   (crear/editar)
//  Registrar pagos                 ✔       ✘         ✔
//  Confirmar/rechazar pagos        ✔       ✘         ✘
//  Eliminar cualquier registro     ✔       ✘         ✘
//  Usuarios                        ✔       ✘         ✘
const { permitirRoles } = require('./auth');
const { PERMISOS } = require('../config/roles');

module.exports = {
  SOLO_AGENTE: permitirRoles(...PERMISOS.estructura),
  AGENTE_O_VENDEDOR: permitirRoles(...PERMISOS.clientes),
  AGENTE_O_COBRADOR: permitirRoles(...PERMISOS.registrarPagos),
};

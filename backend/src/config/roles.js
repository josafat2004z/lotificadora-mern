// Quién puede escribir (crear/editar/eliminar) en cada área. Leer (GET) está permitido a todo usuario con sesión.
const PERMISOS = {
  estructura: ['Agente'],                 // proyectos, manzanas, lotes
  clientes: ['Agente', 'Vendedor'],       // crear y editar clientes
  contratos: ['Agente', 'Vendedor'],      // crear y editar contratos
  registrarPagos: ['Agente', 'Cobrador'], // registrar un pago
  validarPagos: ['Agente'],               // confirmar / rechazar pagos reportados por clientes
  eliminar: ['Agente'],                   // borrar cualquier registro
  usuarios: ['Agente'],                   // administrar usuarios
};
const ROLES = ['Agente', 'Vendedor', 'Cobrador'];
const puede = (rol, accion) => (PERMISOS[accion] || []).includes(rol);

module.exports = { PERMISOS, ROLES, puede };

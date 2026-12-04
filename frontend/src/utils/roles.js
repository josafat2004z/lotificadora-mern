// Misma matriz que el backend (backend/src/config/roles.js). El backend es quien realmente protege;
// esto solo oculta botones que el rol no puede usar, para no mostrar acciones que darían error 403.
export const PERMISOS = {
  estructura: ['Agente'],
  clientes: ['Agente', 'Vendedor'],
  contratos: ['Agente', 'Vendedor'],
  registrarPagos: ['Agente', 'Cobrador'],
  validarPagos: ['Agente'],
  eliminar: ['Agente'],
  usuarios: ['Agente'],
};
export const puedeHacer = (rol, accion) => (PERMISOS[accion] || []).includes(rol);

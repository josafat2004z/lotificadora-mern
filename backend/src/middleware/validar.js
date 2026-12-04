// Validación de datos de entrada, sin dependencias externas.
// Uso en una ruta:  router.post('/', validar(esquemaCliente), controlador.crear)
//
// Un esquema es un objeto { campo: regla }. Reglas disponibles:
//   tipo: 'texto' | 'numero' | 'entero' | 'fecha' | 'email' | 'mongoId' | 'booleano'
//   requerido: true      -> el campo debe venir y no estar vacío
//   min / max            -> largo (texto) o valor (numero/entero)
//   enum: [..]           -> valores permitidos
//   patron: /regex/      -> formato del texto
//   etiqueta: 'Nombre'   -> nombre amigable para el mensaje de error
// Si la petición falla, responde 400 con el mismo formato que el manejador de errores:
//   { mensaje: 'Error 1. Error 2.', detalles: ['Error 1.', 'Error 2.'] }

const ID_MONGO = /^[a-f\d]{24}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

function validarCampo(campo, valor, regla) {
  const nombre = regla.etiqueta || campo;

  if (vacio(valor)) {
    return regla.requerido ? `${nombre} es obligatorio.` : null;
  }

  switch (regla.tipo || 'texto') {
    case 'texto': {
      if (typeof valor === 'number') valor = String(valor); // un lote "12" puede llegar como número
      if (typeof valor !== 'string') return `${nombre} debe ser texto.`;
      const largo = valor.trim().length;
      if (regla.min && largo < regla.min) return `${nombre} debe tener al menos ${regla.min} caracteres.`;
      if (regla.max && largo > regla.max) return `${nombre} no puede pasar de ${regla.max} caracteres.`;
      if (regla.patron && !regla.patron.test(valor.trim())) return regla.mensajePatron || `${nombre} no tiene un formato válido.`;
      break;
    }
    case 'email':
      if (typeof valor !== 'string' || !EMAIL.test(valor.trim())) return `${nombre} no es un correo válido.`;
      break;
    case 'mongoId':
      if (typeof valor !== 'string' || !ID_MONGO.test(valor)) return `${nombre} no es un identificador válido.`;
      break;
    case 'booleano':
      if (typeof valor !== 'boolean') return `${nombre} debe ser verdadero o falso.`;
      break;
    case 'fecha': {
      const f = new Date(valor);
      if (isNaN(f.getTime())) return `${nombre} no es una fecha válida.`;
      break;
    }
    case 'numero':
    case 'entero': {
      // Los formularios mandan números como texto ("1500"): se aceptan si son numéricos
      const n = typeof valor === 'number' ? valor : Number(String(valor).trim());
      if (!Number.isFinite(n)) return `${nombre} debe ser un número.`;
      if (regla.tipo === 'entero' && !Number.isInteger(n)) return `${nombre} debe ser un número entero.`;
      if (regla.min !== undefined && n < regla.min) return `${nombre} debe ser ${regla.minExclusivo ? 'mayor que' : 'al menos'} ${regla.min}.`;
      if (regla.minExclusivo && n <= regla.min) return `${nombre} debe ser mayor que ${regla.min}.`;
      if (regla.max !== undefined && n > regla.max) return `${nombre} no puede ser mayor que ${regla.max}.`;
      break;
    }
    default:
      break;
  }

  if (regla.enum && !regla.enum.includes(valor)) {
    return `${nombre} debe ser uno de: ${regla.enum.join(', ')}.`;
  }
  return null;
}

// Revisa un objeto contra un esquema y devuelve la lista de errores (vacía si todo está bien)
function revisar(cuerpo, esquema, { parcial = false } = {}) {
  const datos = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  const errores = [];
  for (const [campo, regla] of Object.entries(esquema)) {
    // En una actualización parcial (PUT) solo se revisan los campos que vienen
    if (parcial && !(campo in datos)) continue;
    // En un PUT un campo vacío (ej. la contraseña que no se quiere cambiar) se ignora
    const error = validarCampo(campo, datos[campo], parcial ? { ...regla, requerido: false } : regla);
    if (error) errores.push(error);
  }
  return errores;
}

// Reglas que cruzan varios campos (ej: la prima no puede superar el precio)
function validar(esquema, { parcial = false, extra } = {}) {
  return (req, res, next) => {
    const errores = revisar(req.body, esquema, { parcial });
    if (extra && errores.length === 0) {
      const e = extra(req.body || {});
      if (e) errores.push(...[].concat(e));
    }
    if (errores.length > 0) {
      // 'mensaje' junta los errores para que el formulario los muestre tal cual; 'detalles' los trae por separado
      return res.status(400).json({ mensaje: errores.join(' '), detalles: errores });
    }
    next();
  };
}

// Valida que el :id de la URL sea un ObjectId de Mongo (evita errores de casteo)
function validarId(param = 'id') {
  return (req, res, next) => {
    if (!ID_MONGO.test(req.params[param] || '')) {
      return res.status(400).json({ mensaje: 'Identificador inválido.' });
    }
    next();
  };
}

module.exports = { validar, validarId, revisar, validarCampo };

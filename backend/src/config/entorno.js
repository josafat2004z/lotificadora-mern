// Revisión del entorno al arrancar. En producción el servidor NO arranca con una configuración insegura.
const SECRETOS_DEBILES = ['cambia_esto_por_un_secreto_largo_y_unico', 'secret', 'secreto', '123456', 'changeme'];

function revisarEntorno(env = process.env) {
  const produccion = env.NODE_ENV === 'production';
  const errores = [];
  const avisos = [];

  if (!env.MONGO_URI) errores.push('Falta MONGO_URI (cadena de conexión de MongoDB Atlas).');

  const secreto = env.JWT_SECRET || '';
  if (!secreto) errores.push('Falta JWT_SECRET.');
  else if (SECRETOS_DEBILES.includes(secreto) || secreto.length < 24) {
    (produccion ? errores : avisos).push('JWT_SECRET es débil: usa una frase aleatoria de 24+ caracteres.');
  }

  if (!env.CLIENT_URL || env.CLIENT_URL === '*') {
    (produccion ? errores : avisos).push('CLIENT_URL debe ser la dirección del frontend (ej. https://mi-app.netlify.app).');
  }

  return { produccion, errores, avisos };
}

// "https://a.com, https://b.com/" -> ['https://a.com','https://b.com']
function origenesPermitidos(env = process.env) {
  return (env.CLIENT_URL || '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
}

module.exports = { revisarEntorno, origenesPermitidos };

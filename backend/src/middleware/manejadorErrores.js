// Middleware centralizado de errores: cualquier throw/next(error) termina acá
function manejadorErrores(err, _req, res, _next) {
  console.error(err.type || err.name, err.message);

  if (err.name === 'ValidationError') {
    const mensajes = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ mensaje: mensajes.join(' '), detalles: mensajes });
  }

  if (err.code === 11000) {
    const campo = Object.keys(err.keyValue || {})[0] || 'campo';
    return res.status(409).json({ mensaje: `Ya existe un registro con ese ${campo}.` });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ mensaje: 'Identificador inválido.' });
  }

  // JSON mal formado o cuerpo demasiado grande (los lanza express.json)
  if (err.type === 'entity.parse.failed') return res.status(400).json({ mensaje: 'El JSON enviado no es válido.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ mensaje: 'El archivo o los datos enviados son demasiado grandes.' });

  const codigo = err.statusCode || 500;
  // En producción no se muestran detalles internos de errores inesperados
  const mensaje = codigo >= 500 && process.env.NODE_ENV === 'production'
    ? 'Error interno del servidor. Inténtalo de nuevo más tarde.'
    : err.message || 'Error interno del servidor.';
  return res.status(codigo).json({ mensaje });
}

module.exports = manejadorErrores;

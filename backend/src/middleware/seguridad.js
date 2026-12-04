// Seguridad básica sin dependencias extra (equivale a lo esencial de "helmet" y "express-mongo-sanitize").

// Cabeceras HTTP de protección
function cabecerasSeguras(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');           // el navegador no "adivina" tipos de archivo
  res.setHeader('X-Frame-Options', 'DENY');                     // la API no puede incrustarse en iframes
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); // el frontend (otro dominio) puede leer la API
  res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  res.setHeader('Cache-Control', 'no-store');                   // datos de clientes: que no se guarden en caché
  res.removeHeader('X-Powered-By');
  next();
}

// Quita claves peligrosas ($where, $gt, "a.b", __proto__) del body/query/params para evitar inyección NoSQL
function limpiar(valor) {
  if (Array.isArray(valor)) return valor.map(limpiar);
  if (valor && typeof valor === 'object' && !(valor instanceof Date) && !Buffer.isBuffer(valor)) {
    const limpio = {};
    for (const [k, v] of Object.entries(valor)) {
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      limpio[k] = limpiar(v);
    }
    return limpio;
  }
  return valor;
}

function sanitizarEntrada(req, _res, next) {
  if (req.body) req.body = limpiar(req.body);
  if (req.query) {
    const q = limpiar(req.query);
    for (const k of Object.keys(req.query)) delete req.query[k];
    Object.assign(req.query, q);
  }
  if (req.params) req.params = limpiar(req.params);
  next();
}

module.exports = { cabecerasSeguras, sanitizarEntrada, limpiar };

// Pruebas de seguridad y autorización (sin base de datos). Ejecutar: npm test
const test = require('node:test');
const assert = require('node:assert');
const { limpiar, cabecerasSeguras, sanitizarEntrada } = require('../src/middleware/seguridad');
const { revisarEntorno, origenesPermitidos } = require('../src/config/entorno');
const limitarIntentos = require('../src/middleware/limitarIntentos');
const manejadorErrores = require('../src/middleware/manejadorErrores');
const { PERMISOS, ROLES, puede } = require('../src/config/roles');

function resFalso() {
  const r = { cabeceras: {}, codigo: 200, cuerpo: null, oyentes: {} };
  r.setHeader = (k, v) => { r.cabeceras[k] = v; };
  r.removeHeader = (k) => { delete r.cabeceras[k]; };
  r.status = (c) => { r.codigo = c; r.statusCode = c; return r; };
  r.json = (b) => { r.cuerpo = b; return r; };
  r.on = (ev, fn) => { r.oyentes[ev] = fn; };
  r.terminar = (c) => { r.statusCode = c; r.oyentes.finish && r.oyentes.finish(); };
  return r;
}

test('limpiar elimina operadores NoSQL y claves peligrosas', () => {
  const sucio = { nombreUsuario: { $gt: '' }, ok: 'texto', anidado: { $where: '1', a: { 'b.c': 1, bien: 2 } }, lista: [{ $ne: 1, x: 1 }] };
  const limpio = limpiar(sucio);
  assert.deepStrictEqual(limpio, { nombreUsuario: {}, ok: 'texto', anidado: { a: { bien: 2 } }, lista: [{ x: 1 }] });
});

test('limpiar no toca valores normales (texto, números, fechas, base64)', () => {
  const f = new Date();
  assert.deepStrictEqual(limpiar({ n: 5, t: 'hola', f, b: 'iVBORw0KGgo=' }), { n: 5, t: 'hola', f, b: 'iVBORw0KGgo=' });
});

test('limpiar ignora __proto__ inyectado por JSON.parse', () => {
  const limpio = limpiar(JSON.parse('{"__proto__":{"admin":true},"a":1}'));
  assert.strictEqual(limpio.admin, undefined);
  assert.strictEqual(limpio.a, 1);
});

test('sanitizarEntrada limpia body y query', () => {
  const req = { body: { u: { $gt: '' } }, query: { q: { $ne: 1 }, ok: '1' }, params: {} };
  sanitizarEntrada(req, {}, () => {});
  assert.deepStrictEqual(req.body, { u: {} });
  assert.deepStrictEqual({ ...req.query }, { q: {}, ok: '1' });
});

test('cabeceras seguras presentes y sin X-Powered-By', () => {
  const res = resFalso();
  res.cabeceras['X-Powered-By'] = 'Express';
  let siguio = false;
  cabecerasSeguras({}, res, () => { siguio = true; });
  assert.ok(siguio);
  assert.strictEqual(res.cabeceras['X-Content-Type-Options'], 'nosniff');
  assert.strictEqual(res.cabeceras['X-Frame-Options'], 'DENY');
  assert.ok(res.cabeceras['Strict-Transport-Security']);
  assert.strictEqual(res.cabeceras['X-Powered-By'], undefined);
});

test('entorno: en producción rechaza secreto débil y CLIENT_URL vacío', () => {
  const r = revisarEntorno({ NODE_ENV: 'production', MONGO_URI: 'mongodb://x', JWT_SECRET: 'secret' });
  assert.ok(r.errores.length >= 2);
});

test('entorno: configuración correcta de producción no da errores', () => {
  const r = revisarEntorno({ NODE_ENV: 'production', MONGO_URI: 'mongodb://x', JWT_SECRET: 'una-frase-larga-y-aleatoria-de-32-caracteres', CLIENT_URL: 'https://app.netlify.app' });
  assert.deepStrictEqual(r.errores, []);
});

test('entorno: en desarrollo el secreto débil solo avisa', () => {
  const r = revisarEntorno({ MONGO_URI: 'mongodb://x', JWT_SECRET: 'cambia_esto_por_un_secreto_largo_y_unico' });
  assert.deepStrictEqual(r.errores, []);
  assert.ok(r.avisos.length >= 1);
});

test('CORS: CLIENT_URL admite varios orígenes y quita la barra final', () => {
  assert.deepStrictEqual(origenesPermitidos({ CLIENT_URL: 'https://a.com/, https://b.com' }), ['https://a.com', 'https://b.com']);
  assert.deepStrictEqual(origenesPermitidos({}), []);
});

test('limitador de login: bloquea tras 3 fallos y un acierto reinicia', () => {
  const lim = limitarIntentos({ maximo: 3, soloFallos: true });
  const req = { ip: '1.1.1.1' };
  const intento = (codigo) => {
    const res = resFalso();
    let paso = false;
    lim(req, res, () => { paso = true; });
    if (paso) res.terminar(codigo);
    return { paso, res };
  };
  assert.ok(intento(401).paso); assert.ok(intento(401).paso); assert.ok(intento(401).paso);
  const bloqueado = intento(401);
  assert.strictEqual(bloqueado.paso, false);
  assert.strictEqual(bloqueado.res.codigo, 429);

  const lim2 = limitarIntentos({ maximo: 3, soloFallos: true });
  const req2 = { ip: '2.2.2.2' };
  const probar = (codigo) => { const res = resFalso(); let p = false; lim2(req2, res, () => { p = true; }); if (p) res.terminar(codigo); return p; };
  probar(401); probar(401); probar(200); // acierto reinicia
  assert.ok(probar(401) && probar(401) && probar(401));
});

test('limitador de login: los aciertos no cuentan', () => {
  const lim = limitarIntentos({ maximo: 2, soloFallos: true });
  for (let i = 0; i < 10; i++) {
    const res = resFalso(); let p = false;
    lim({ ip: '3.3.3.3' }, res, () => { p = true; });
    assert.ok(p); res.terminar(200);
  }
});

test('manejador de errores: JSON inválido → 400, cuerpo grande → 413', () => {
  const silencio = console.error; console.error = () => {};
  let res = resFalso();
  manejadorErrores({ type: 'entity.parse.failed', message: 'x' }, {}, res, () => {});
  assert.strictEqual(res.codigo, 400);
  res = resFalso();
  manejadorErrores({ type: 'entity.too.large', message: 'x' }, {}, res, () => {});
  assert.strictEqual(res.codigo, 413);
  console.error = silencio;
});

test('manejador de errores: en producción no filtra detalles internos', () => {
  const silencio = console.error; console.error = () => {};
  const antes = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const res = resFalso();
  manejadorErrores(new Error('MongoServerError: password for user xyz'), {}, res, () => {});
  process.env.NODE_ENV = antes;
  console.error = silencio;
  assert.strictEqual(res.codigo, 500);
  assert.ok(!/xyz|Mongo/.test(res.cuerpo.mensaje));
});

test('matriz de roles: cada rol puede solo lo que le corresponde', () => {
  assert.deepStrictEqual(ROLES, ['Agente', 'Vendedor', 'Cobrador']);
  for (const accion of Object.keys(PERMISOS)) assert.ok(puede('Agente', accion), `Agente debe poder ${accion}`);
  assert.ok(puede('Vendedor', 'clientes') && puede('Vendedor', 'contratos'));
  assert.ok(!puede('Vendedor', 'registrarPagos') && !puede('Vendedor', 'eliminar') && !puede('Vendedor', 'estructura'));
  assert.ok(puede('Cobrador', 'registrarPagos'));
  assert.ok(!puede('Cobrador', 'validarPagos') && !puede('Cobrador', 'clientes') && !puede('Cobrador', 'eliminar') && !puede('Cobrador', 'usuarios'));
  assert.ok(!puede('Invitado', 'clientes'));
});

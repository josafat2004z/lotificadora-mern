const test = require('node:test');
const assert = require('node:assert');
const { validar, validarId } = require('../src/middleware/validar');
const esquemas = require('../src/validaciones/esquemas');

// Simula req/res de Express para probar el middleware sin levantar el servidor
function correr(mw, { body = {}, params = {} } = {}) {
  return new Promise((resolve) => {
    const res = {
      status(c) { this.codigo = c; return this; },
      json(o) { resolve({ codigo: this.codigo, cuerpo: o }); },
    };
    mw({ body, params }, res, () => resolve({ codigo: 'next' }));
  });
}
const ID = '64b7f0c2a1b2c3d4e5f60718';

test('cliente: nombre obligatorio y correo válido', async () => {
  const r = await correr(validar(esquemas.cliente), { body: { correo: 'no-es-correo' } });
  assert.strictEqual(r.codigo, 400);
  assert.ok(r.cuerpo.mensaje.includes('nombre completo') && r.cuerpo.mensaje.includes('correo'));
  assert.ok(r.cuerpo.detalles.some((d) => d.includes('nombre completo')));
  assert.ok(r.cuerpo.detalles.some((d) => d.includes('correo')));
});

test('cliente válido pasa', async () => {
  const r = await correr(validar(esquemas.cliente), {
    body: { nombreCompleto: 'Ana Pérez', identidad: '0801-1990-12345', telefono: '9999-8888', correo: 'ana@correo.com' },
  });
  assert.strictEqual(r.codigo, 'next');
});

test('cliente: campos opcionales vacíos no estorban', async () => {
  const r = await correr(validar(esquemas.cliente), { body: { nombreCompleto: 'Ana Pérez', identidad: '', telefono: '', correo: '' } });
  assert.strictEqual(r.codigo, 'next');
});

test('lote: área debe ser mayor que cero y manzana un id válido', async () => {
  const r = await correr(validar(esquemas.lote), { body: { manzana: 'abc', numeroLote: '12', areaM2: 0 } });
  assert.strictEqual(r.codigo, 400);
  assert.strictEqual(r.cuerpo.detalles.length, 2);
});

test('lote: acepta números como texto y numeroLote numérico', async () => {
  const r = await correr(validar(esquemas.lote), { body: { manzana: ID, numeroLote: 12, areaM2: '250.5', precio: '1000' } });
  assert.strictEqual(r.codigo, 'next');
});

test('contrato: la prima no puede superar el precio', async () => {
  const body = { cliente: ID, lote: ID, precioTotal: 1000, prima: 5000, numeroCuotas: 12, valorCuota: 10, fechaPrimeraCuota: '2026-12-01' };
  const r = await correr(validar(esquemas.contrato, { extra: esquemas.contratoExtra }), { body });
  assert.strictEqual(r.codigo, 400);
  assert.ok(r.cuerpo.detalles[0].includes('prima'));
});

test('contrato: cuotas deben ser un entero >= 1', async () => {
  const body = { cliente: ID, lote: ID, precioTotal: 1000, numeroCuotas: 2.5, fechaPrimeraCuota: '2026-12-01' };
  const r = await correr(validar(esquemas.contrato), { body });
  assert.strictEqual(r.codigo, 400);
});

test('pago: monto > 0 y método permitido', async () => {
  const mal = await correr(validar(esquemas.pago), { body: { contrato: ID, monto: -5, metodo: 'Bitcoin' } });
  assert.strictEqual(mal.codigo, 400);
  const bien = await correr(validar(esquemas.pago), { body: { contrato: ID, cuota: null, monto: '500', metodo: 'Efectivo', fecha: '2026-11-01T00:00:00Z', numeroRecibo: '', observacion: '' } });
  assert.strictEqual(bien.codigo, 'next');
});

test('usuario: contraseña mínima en alta; en edición vacía se ignora', async () => {
  const alta = await correr(validar(esquemas.usuario), { body: { nombreUsuario: 'ana', nombreCompleto: 'Ana Pérez', contrasena: '123' } });
  assert.strictEqual(alta.codigo, 400);
  const edicion = await correr(validar(esquemas.usuario, { parcial: true }), { body: { nombreUsuario: 'ana', nombreCompleto: 'Ana Pérez', rol: 'Cobrador', contrasena: '' } });
  assert.strictEqual(edicion.codigo, 'next');
  const rolMalo = await correr(validar(esquemas.usuario, { parcial: true }), { body: { rol: 'Administrador' } });
  assert.strictEqual(rolMalo.codigo, 400);
});

test('rechazo exige motivo', async () => {
  const r = await correr(validar(esquemas.rechazo), { body: {} });
  assert.strictEqual(r.codigo, 400);
});

test('id inválido en la URL', async () => {
  assert.strictEqual((await correr(validarId(), { params: { id: '123' } })).codigo, 400);
  assert.strictEqual((await correr(validarId(), { params: { id: ID } })).codigo, 'next');
});

test('cuerpo ausente no rompe', async () => {
  const r = await correr(validar(esquemas.login), { body: undefined });
  assert.strictEqual(r.codigo, 400);
});

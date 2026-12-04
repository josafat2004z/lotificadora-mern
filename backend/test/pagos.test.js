const test = require('node:test');
const assert = require('node:assert');
const { repartirMonto, validarComprobante, validarReporte } = require('../src/utils/pagos');

const cuotas = [
  { _id: 'a', numeroCuota: 1, monto: 1000, montoPagado: 400 },
  { _id: 'b', numeroCuota: 2, monto: 1000, montoPagado: 0 },
];

test('repartirMonto: llena la primera cuota y pasa el excedente a la siguiente', () => {
  const r = repartirMonto(cuotas, 1200);
  assert.deepStrictEqual(r.aplicaciones.map((a) => a.monto), [600, 600]);
  assert.strictEqual(r.sobrante, 0);
});
test('repartirMonto: sobrante cuando no quedan cuotas', () => {
  const r = repartirMonto(cuotas, 2000);
  assert.strictEqual(r.sobrante, 400);
});
test('repartirMonto: monto menor a la cuota', () => {
  const r = repartirMonto(cuotas, 100.5);
  assert.strictEqual(r.aplicaciones.length, 1);
  assert.strictEqual(r.aplicaciones[0].monto, 100.5);
});

const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(20)]).toString('base64');
test('comprobante PNG válido', () => {
  assert.ok(validarComprobante({ nombre: 'a.png', tipo: 'image/png', base64: png }).ok);
});
test('comprobante con tipo falso se rechaza', () => {
  assert.ok(!validarComprobante({ tipo: 'application/pdf', base64: png }).ok);
});
test('comprobante tipo no permitido o ausente', () => {
  assert.ok(!validarComprobante({ tipo: 'text/html', base64: png }).ok);
  assert.ok(!validarComprobante(undefined).ok);
});
test('comprobante demasiado grande', () => {
  const big = Buffer.concat([Buffer.from('%PDF'), Buffer.alloc(3 * 1024 * 1024)]).toString('base64');
  assert.ok(!validarComprobante({ tipo: 'application/pdf', base64: big }).ok);
});
test('validarReporte', () => {
  const hoy = new Date().toISOString();
  assert.strictEqual(validarReporte({ monto: 500, fecha: hoy, metodo: 'Transferencia' }, 1000), null);
  assert.ok(validarReporte({ monto: 0, fecha: hoy, metodo: 'Transferencia' }, 1000));
  assert.ok(validarReporte({ monto: 2000, fecha: hoy, metodo: 'Transferencia' }, 1000));
  assert.ok(validarReporte({ monto: 5, fecha: '2999-01-01', metodo: 'Transferencia' }, 1000));
  assert.ok(validarReporte({ monto: 5, fecha: hoy, metodo: 'Bitcoin' }, 1000));
});

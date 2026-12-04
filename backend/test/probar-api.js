// Prueba de extremo a extremo de la API: manda solicitudes reales al servidor y verifica
// las respuestas (códigos, formato JSON y datos guardados en MongoDB).
//
// Uso (con el backend corriendo y el usuario admin creado con `npm run seed`):
//   npm run probar
//   API_URL=http://localhost:4000/api npm run probar     (otra dirección)
//
// Crea datos de prueba con un sufijo único y los borra al final.
const API = process.env.API_URL || 'http://localhost:4000/api';
const USUARIO = process.env.ADMIN_USER || 'admin';
const CLAVE = process.env.ADMIN_PASS || 'admin123';
const sufijo = Date.now().toString().slice(-6);

// PNG mínimo válido de 1x1 píxel, para simular un comprobante
const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

let ok = 0;
let mal = 0;
const fallas = [];

function paso(nombre, condicion, detalle = '') {
  if (condicion) { ok++; console.log(`  ✅ ${nombre}`); }
  else { mal++; fallas.push(nombre); console.log(`  ❌ ${nombre} ${detalle ? `→ ${detalle}` : ''}`); }
}

async function pedir(metodo, ruta, cuerpo, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${API}${ruta}`, { method: metodo, headers, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  let datos = null;
  try { datos = await r.json(); } catch { /* respuesta sin JSON */ }
  return { codigo: r.status, datos };
}

function titulo(t) { console.log(`\n▶ ${t}`); }

(async () => {
  const creados = { usuarios: [] };
  console.log(`Probando la API en ${API}\n`);

  titulo('Visita 2 · Servidor y autenticación');
  let r = await pedir('GET', '/salud');
  paso('GET /salud responde 200 con JSON', r.codigo === 200 && r.datos?.estado === 'ok');

  r = await pedir('POST', '/auth/login', {});
  paso('Login sin datos → 400 con detalles', r.codigo === 400 && Array.isArray(r.datos?.detalles));
  r = await pedir('POST', '/auth/login', { nombreUsuario: USUARIO, contrasena: 'mala-clave' });
  paso('Login con clave incorrecta → 401', r.codigo === 401);
  r = await pedir('POST', '/auth/login', { nombreUsuario: USUARIO, contrasena: CLAVE });
  paso('Login correcto → 200 y token', r.codigo === 200 && !!r.datos?.token);
  paso('La respuesta no expone el hash de la contraseña', r.datos?.usuario && !('contrasenaHash' in r.datos.usuario));
  const token = r.datos?.token;
  if (!token) { console.log('\nNo se pudo iniciar sesión: revisa usuario/clave y que el backend esté corriendo.'); process.exit(1); }

  r = await pedir('GET', '/clientes');
  paso('Ruta protegida sin token → 401', r.codigo === 401);
  r = await pedir('GET', '/auth/perfil', null, token);
  paso('GET /auth/perfil con token → 200', r.codigo === 200 && r.datos?.usuario?.nombreUsuario === USUARIO);
  r = await pedir('GET', '/ruta-que-no-existe');
  paso('Ruta inexistente → 404 con JSON', r.codigo === 404);

  titulo('Visita 2 y 3 · Registro, consulta y validaciones');
  r = await pedir('POST', '/proyectos', { nombre: '' }, token);
  paso('Proyecto sin nombre → 400', r.codigo === 400);
  r = await pedir('POST', '/proyectos', { nombre: `Proyecto Prueba ${sufijo}`, ubicacion: 'El Paraíso' }, token);
  paso('Crear proyecto → 201', r.codigo === 201 && !!r.datos?._id);
  creados.proyecto = r.datos?._id;

  r = await pedir('POST', '/manzanas', { proyecto: creados.proyecto, nombre: `M${sufijo}` }, token);
  paso('Crear manzana → 201', r.codigo === 201);
  creados.manzana = r.datos?._id;
  const nombreManzana = r.datos?.nombre;

  r = await pedir('POST', '/lotes', { manzana: creados.manzana, numeroLote: `T${sufijo}`, areaM2: 0, precio: 1000 }, token);
  paso('Lote con área 0 → 400', r.codigo === 400);
  r = await pedir('POST', '/lotes', { manzana: creados.manzana, numeroLote: `T${sufijo}`, areaM2: 250, precio: 60000 }, token);
  paso('Crear lote → 201 y estado Disponible', r.codigo === 201 && r.datos?.estado === 'Disponible');
  creados.lote = r.datos?._id;
  const numeroLote = r.datos?.numeroLote;
  r = await pedir('POST', '/lotes', { manzana: creados.manzana, numeroLote, areaM2: 100, precio: 1 }, token);
  paso('Lote repetido en la misma manzana → 409', r.codigo === 409);

  r = await pedir('POST', '/clientes', { nombreCompleto: 'X', correo: 'no-es-correo' }, token);
  paso('Cliente con datos inválidos → 400', r.codigo === 400 && r.datos?.detalles?.length >= 1);
  r = await pedir('POST', '/clientes', { nombreCompleto: `Cliente Prueba ${sufijo}`, identidad: '0801-1990-12345', telefono: '9999-8888', correo: 'prueba@correo.com' }, token);
  paso('Crear cliente → 201', r.codigo === 201);
  creados.cliente = r.datos?._id;
  r = await pedir('GET', `/clientes/${creados.cliente}`, null, token);
  paso('Consultar cliente por id → 200', r.codigo === 200 && r.datos?.telefono === '9999-8888');
  r = await pedir('PUT', `/clientes/${creados.cliente}`, { telefono: '8888-7777' }, token);
  paso('Modificar cliente → 200 y dato actualizado', r.codigo === 200 && r.datos?.telefono === '8888-7777');
  r = await pedir('GET', `/clientes?buscar=${encodeURIComponent('Prueba ' + sufijo)}`, null, token);
  paso('Buscar clientes por texto → lista con 1', r.codigo === 200 && r.datos?.length === 1);
  r = await pedir('GET', '/clientes/123', null, token);
  paso('Id mal formado → 400', r.codigo === 400);

  titulo('Visita 3 · Contratos, cuotas y pagos (Área de Empresa)');
  const hoy = new Date();
  const proxMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 5).toISOString();
  const contratoBody = {
    cliente: creados.cliente, lote: creados.lote, precioTotal: 60000, prima: 6000,
    numeroCuotas: 12, valorCuota: 4500, frecuencia: 'Mensual', fechaPrimeraCuota: proxMes,
  };
  r = await pedir('POST', '/contratos', { ...contratoBody, prima: 999999 }, token);
  paso('Contrato con prima mayor al precio → 400', r.codigo === 400);
  r = await pedir('POST', '/contratos', contratoBody, token);
  paso('Crear contrato → 201', r.codigo === 201 && !!r.datos?._id);
  creados.contrato = r.datos?._id;
  const codigoPublico = r.datos?.codigoPublico;
  r = await pedir('GET', `/contratos/${creados.contrato}`, null, token);
  paso('El contrato generó 12 cuotas', r.datos?.cuotas?.length === 12);
  paso('La prima quedó registrada como pago (saldo = 54000)', r.datos?.saldo === 54000, `saldo=${r.datos?.saldo}`);
  const cuota1 = r.datos?.cuotas?.[0]?._id;
  r = await pedir('POST', '/contratos', contratoBody, token);
  paso('Segundo contrato sobre el mismo lote → 400', r.codigo === 400);

  r = await pedir('POST', '/pagos', { contrato: creados.contrato, monto: -10 }, token);
  paso('Pago con monto negativo → 400', r.codigo === 400);
  r = await pedir('POST', '/pagos', { contrato: creados.contrato, cuota: cuota1, monto: 4500, metodo: 'Efectivo' }, token);
  paso('Registrar pago de la cuota 1 → 201', r.codigo === 201);
  r = await pedir('GET', `/contratos/${creados.contrato}`, null, token);
  paso('El saldo bajó a 49500', r.datos?.saldo === 49500, `saldo=${r.datos?.saldo}`);
  paso('La cuota 1 quedó Pagada', r.datos?.cuotas?.[0]?.estado === 'Pagada');
  r = await pedir('GET', '/dashboard/resumen', null, token);
  paso('Dashboard devuelve resumen', r.codigo === 200);

  titulo('Visita 3 y 4 · Pagos desde el portal del cliente (Área de Clientes)');
  r = await pedir('POST', '/portal/buscar', { numeroLote: 'NO-EXISTE-999' });
  paso('Portal: lote inexistente → 404', r.codigo === 404);
  r = await pedir('POST', '/portal/buscar', { numeroLote, manzana: nombreManzana });
  paso('Portal: consulta por lote → estado de cuenta', r.codigo === 200 && r.datos?.saldo === 49500, `saldo=${r.datos?.saldo}`);
  paso('Portal: no expone identidad ni correo', r.datos && !('identidad' in r.datos) && !('correo' in r.datos));
  r = await pedir('GET', `/portal/${codigoPublico}`);
  paso('Portal: consulta por link con código → 200', r.codigo === 200 && r.datos?.numeroContrato);

  const fechaHoy = new Date().toISOString().slice(0, 10);
  const reporte = { monto: 4500, fecha: fechaHoy, metodo: 'Transferencia', referencia: `REF${sufijo}`, comprobante: { nombre: 'comprobante.png', tipo: 'image/png', base64: PNG_B64 } };
  r = await pedir('POST', `/portal/${codigoPublico}/pagos`, { ...reporte, comprobante: undefined });
  paso('Reportar pago sin comprobante → 400', r.codigo === 400);
  r = await pedir('POST', `/portal/${codigoPublico}/pagos`, { ...reporte, comprobante: { nombre: 'x.pdf', tipo: 'application/pdf', base64: PNG_B64 } });
  paso('Comprobante cuyo contenido no coincide con su tipo → 400', r.codigo === 400);
  r = await pedir('POST', `/portal/${codigoPublico}/pagos`, { ...reporte, monto: 9999999 });
  paso('Reportar más que el saldo → 400', r.codigo === 400);
  r = await pedir('POST', `/portal/${codigoPublico}/pagos`, reporte);
  paso('Reportar pago con comprobante → 201', r.codigo === 201, JSON.stringify(r.datos));

  r = await pedir('GET', `/portal/${codigoPublico}`);
  paso('El pago aparece Pendiente en el historial del cliente', r.datos?.historialPagos?.some((p) => p.estado === 'Pendiente' && p.monto === 4500));
  paso('Mientras está pendiente el saldo NO cambia (49500)', r.datos?.saldo === 49500, `saldo=${r.datos?.saldo}`);

  titulo('Visita 3 · Validación del pago por el Agente');
  r = await pedir('GET', '/pagos/pendientes/resumen', null, token);
  paso('Resumen de pendientes → al menos 1', r.codigo === 200 && r.datos?.cantidad >= 1);
  r = await pedir('GET', '/pagos?estado=Pendiente', null, token);
  const pendiente = (r.datos || []).find((p) => p.referencia === `REF${sufijo}`);
  paso('El pago pendiente aparece en el listado del Agente', !!pendiente);
  paso('El listado no trae los bytes del comprobante', pendiente && !pendiente.comprobante?.datos);
  const rc = await fetch(`${API}/pagos/${pendiente?._id}/comprobante`, { headers: { Authorization: `Bearer ${token}` } });
  paso('El Agente puede ver el comprobante (image/png)', rc.status === 200 && (rc.headers.get('content-type') || '').includes('image/png'));
  const rcSin = await fetch(`${API}/pagos/${pendiente?._id}/comprobante`);
  paso('Sin sesión no se puede ver el comprobante → 401', rcSin.status === 401);

  r = await pedir('POST', `/pagos/${pendiente?._id}/rechazar`, {}, token);
  paso('Rechazar sin motivo → 400', r.codigo === 400);
  r = await pedir('POST', `/pagos/${pendiente?._id}/confirmar`, {}, token);
  paso('Confirmar pago → 200', r.codigo === 200, JSON.stringify(r.datos)?.slice(0, 120));
  r = await pedir('POST', `/pagos/${pendiente?._id}/confirmar`, {}, token);
  paso('Confirmar dos veces → 409', r.codigo === 409);
  r = await pedir('GET', `/portal/${codigoPublico}`);
  paso('Tras confirmar, el saldo baja a 45000', r.datos?.saldo === 45000, `saldo=${r.datos?.saldo}`);
  paso('El historial del cliente lo muestra Confirmado', r.datos?.historialPagos?.some((p) => p.referencia === `REF${sufijo}` && p.estado === 'Confirmado'));

  r = await pedir('POST', `/portal/${codigoPublico}/pagos`, { ...reporte, referencia: `RECH${sufijo}` });
  r = await pedir('GET', '/pagos?estado=Pendiente', null, token);
  const aRechazar = (r.datos || []).find((p) => p.referencia === `RECH${sufijo}`);
  r = await pedir('POST', `/pagos/${aRechazar?._id}/rechazar`, { motivo: 'El monto no coincide con el comprobante' }, token);
  paso('Rechazar con motivo → 200', r.codigo === 200 && r.datos?.estado === 'Rechazado');
  r = await pedir('GET', `/portal/${codigoPublico}`);
  const rech = r.datos?.historialPagos?.find((p) => p.referencia === `RECH${sufijo}`);
  paso('El cliente ve el pago Rechazado con el motivo', rech?.estado === 'Rechazado' && !!rech?.motivoRechazo);
  paso('Un pago rechazado no cambia el saldo (45000)', r.datos?.saldo === 45000, `saldo=${r.datos?.saldo}`);

  titulo('Visita 3 · Usuarios, roles y permisos');
  r = await pedir('POST', '/usuarios', { nombreUsuario: 'ab', nombreCompleto: 'Prueba', contrasena: '123' }, token);
  paso('Crear usuario con datos inválidos → 400', r.codigo === 400);
  const userCob = `cobrador${sufijo}`;
  r = await pedir('POST', '/usuarios', { nombreUsuario: userCob, nombreCompleto: 'Cobrador de Prueba', contrasena: 'clave123', rol: 'Cobrador' }, token);
  paso('Agente crea un usuario Cobrador → 201', r.codigo === 201);
  creados.usuarios.push(r.datos?._id);
  r = await pedir('POST', '/auth/login', { nombreUsuario: userCob, contrasena: 'clave123' });
  const tokenCob = r.datos?.token;
  paso('El Cobrador inicia sesión', !!tokenCob);
  r = await pedir('GET', '/usuarios', null, tokenCob);
  paso('El Cobrador NO puede administrar usuarios → 403', r.codigo === 403);
  r = await pedir('POST', `/pagos/${aRechazar?._id}/confirmar`, {}, tokenCob);
  paso('El Cobrador NO puede confirmar pagos → 403', r.codigo === 403);
  r = await pedir('GET', '/clientes', null, tokenCob);
  paso('El Cobrador sí puede consultar clientes → 200', r.codigo === 200);

  titulo('Tercer parcial · Roles: Vendedor y Cobrador');
  r = await pedir('POST', '/clientes', { nombreCompleto: 'Intento del Cobrador' }, tokenCob);
  paso('El Cobrador NO puede crear clientes → 403', r.codigo === 403);
  r = await pedir('POST', '/proyectos', { nombre: 'Intento Cobrador' }, tokenCob);
  paso('El Cobrador NO puede crear proyectos → 403', r.codigo === 403);
  const userVen = `vendedor${sufijo}`;
  r = await pedir('POST', '/usuarios', { nombreUsuario: userVen, nombreCompleto: 'Vendedor de Prueba', contrasena: 'clave123', rol: 'Vendedor' }, token);
  paso('Agente crea un usuario Vendedor → 201', r.codigo === 201);
  creados.usuarios.push(r.datos?._id);
  r = await pedir('POST', '/auth/login', { nombreUsuario: userVen, contrasena: 'clave123' });
  const tokenVen = r.datos?.token;
  paso('El Vendedor inicia sesión', !!tokenVen);
  r = await pedir('POST', '/clientes', { nombreCompleto: `Cliente del Vendedor ${sufijo}` }, tokenVen);
  paso('El Vendedor sí puede crear clientes → 201', r.codigo === 201, `codigo=${r.codigo}`);
  const clienteVen = r.datos?._id;
  if (clienteVen) {
    r = await pedir('DELETE', `/clientes/${clienteVen}`, null, tokenVen);
    paso('El Vendedor NO puede eliminar clientes → 403', r.codigo === 403);
    await pedir('DELETE', `/clientes/${clienteVen}`, null, token);
  }
  r = await pedir('POST', '/pagos', { contrato: '0'.repeat(24), monto: 100 }, tokenVen);
  paso('El Vendedor NO puede registrar pagos → 403', r.codigo === 403);
  r = await pedir('POST', '/lotes', { numeroLote: '1' }, tokenVen);
  paso('El Vendedor NO puede crear lotes → 403', r.codigo === 403);
  r = await pedir('GET', '/dashboard/resumen', null, tokenVen);
  paso('El Vendedor sí ve el panel → 200', r.codigo === 200);

  titulo('Tercer parcial · Seguridad básica');
  let raw = await fetch(`${API}/salud`);
  paso('Cabecera X-Content-Type-Options: nosniff', raw.headers.get('x-content-type-options') === 'nosniff');
  paso('Cabecera X-Frame-Options presente', !!raw.headers.get('x-frame-options'));
  paso('No se expone X-Powered-By', !raw.headers.get('x-powered-by'));
  r = await pedir('POST', '/auth/login', { nombreUsuario: { $gt: '' }, contrasena: { $gt: '' } });
  paso('Inyección NoSQL en el login es rechazada (400/401, nunca 200)', r.codigo === 400 || r.codigo === 401, `codigo=${r.codigo}`);
  raw = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"mal": ' });
  paso('JSON mal formado → 400 (no 500)', raw.status === 400, `codigo=${raw.status}`);
  r = await pedir('GET', '/clientes', null, 'token.falso.123');
  paso('Token falso → 401', r.codigo === 401);
  r = await pedir('GET', `/clientes?nombreCompleto[$ne]=x`, null, token);
  paso('Operadores $ en la URL no rompen la consulta', r.codigo === 200 || r.codigo === 400, `codigo=${r.codigo}`);

  titulo('Limpieza de datos de prueba');
  if (creados.contrato) { r = await pedir('DELETE', `/contratos/${creados.contrato}`, null, token); paso('Eliminar contrato de prueba', r.codigo === 200); }
  if (creados.lote) { r = await pedir('DELETE', `/lotes/${creados.lote}`, null, token); paso('Eliminar lote de prueba', r.codigo === 200); }
  if (creados.manzana) await pedir('DELETE', `/manzanas/${creados.manzana}`, null, token);
  if (creados.proyecto) await pedir('DELETE', `/proyectos/${creados.proyecto}`, null, token);
  if (creados.cliente) await pedir('DELETE', `/clientes/${creados.cliente}`, null, token);
  for (const id of creados.usuarios) if (id) await pedir('DELETE', `/usuarios/${id}`, null, token);

  console.log(`\nResultado: ${ok} correctas, ${mal} con falla.`);
  if (mal) { console.log('Fallas:\n - ' + fallas.join('\n - ')); process.exit(1); }
})().catch((e) => {
  console.error('\nNo se pudo conectar con la API. ¿Está corriendo el backend (npm run dev)?\n', e.message);
  process.exit(1);
});

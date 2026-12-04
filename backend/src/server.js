require('dotenv').config();
const app = require('./app');
const conectarDB = require('./config/db');
const { revisarEntorno } = require('./config/entorno');

const entorno = revisarEntorno();
entorno.avisos.forEach((a) => console.warn('⚠️ ', a));
if (entorno.errores.length) {
  entorno.errores.forEach((e) => console.error('❌', e));
  if (entorno.produccion) {
    console.error('Configuración insegura: el servidor no arrancará en producción hasta corregirla.');
    process.exit(1);
  }
}

const PORT = process.env.PORT || 4000;

conectarDB().then(async () => {
  // Migración: el rol 'Administrador' pasó a llamarse 'Agente'.
  try {
    const r = await require('./models/Usuario').updateMany({ rol: 'Administrador' }, { rol: 'Agente' });
    if (r.modifiedCount) console.log(`Roles actualizados a Agente: ${r.modifiedCount}`);
  } catch (e) {
    console.error('No se pudo migrar el rol Administrador -> Agente:', e.message);
  }
  app.listen(PORT, () => {
    console.log(`🚀 Servidor escuchando en http://localhost:${PORT}`);
  });
});

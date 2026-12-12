// Crea (o actualiza) un usuario de prueba por cada rol, para que el docente pueda evaluar los permisos.
// Ejecutar con: npm run seed:demo      (la clave se puede cambiar con DEMO_PASS)
require('dotenv').config();
const mongoose = require('mongoose');
const Usuario = require('../models/Usuario');

const CLAVE = process.env.DEMO_PASS || 'Demo2026!';
const USUARIOS = [
  { nombreUsuario: 'agente.demo', nombreCompleto: 'Agente de Prueba', rol: 'Agente' },
  { nombreUsuario: 'vendedor.demo', nombreCompleto: 'Vendedor de Prueba', rol: 'Vendedor' },
  { nombreUsuario: 'cobrador.demo', nombreCompleto: 'Cobrador de Prueba', rol: 'Cobrador' },
];

async function sembrar() {
  if (CLAVE.length < 8) {
    console.error('❌ DEMO_PASS debe tener al menos 8 caracteres.');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/lotificadora');
  const contrasenaHash = await Usuario.hashearContrasena(CLAVE);
  for (const u of USUARIOS) {
    const existente = await Usuario.findOne({ nombreUsuario: u.nombreUsuario });
    if (existente) {
      existente.contrasenaHash = contrasenaHash;
      existente.rol = u.rol;
      await existente.save();
      console.log(`🔄 ${u.nombreUsuario} (${u.rol}) ya existía: clave restablecida.`);
    } else {
      await Usuario.create({ ...u, contrasenaHash });
      console.log(`✅ ${u.nombreUsuario} (${u.rol}) creado.`);
    }
  }
  console.log(`\nClave de las tres cuentas: ${CLAVE}`);
  await mongoose.disconnect();
}

sembrar().catch((err) => {
  console.error('Error al crear usuarios de prueba:', err.message);
  process.exit(1);
});

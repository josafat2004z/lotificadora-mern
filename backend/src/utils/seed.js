// Script para crear el primer usuario administrador.
// Ejecutar con: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const Usuario = require('../models/Usuario');

// Usuario y clave se pueden poner con ADMIN_USER / ADMIN_PASS (obligatoria en producción:
// nunca se crea un "admin123" en un servidor real).
const USUARIO = process.env.ADMIN_USER || 'admin';
const CLAVE = process.env.ADMIN_PASS || (process.env.NODE_ENV === 'production' ? '' : 'admin123');

async function sembrar() {
  if (!CLAVE || CLAVE.length < 8) {
    console.error('❌ Define ADMIN_PASS (mínimo 8 caracteres) para crear el usuario administrador.');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/lotificadora');

  const existente = await Usuario.findOne({ nombreUsuario: USUARIO });
  if (existente) {
    console.log(`ℹ️  El usuario "${USUARIO}" ya existe. No se creó uno nuevo.`);
  } else {
    const contrasenaHash = await Usuario.hashearContrasena(CLAVE);
    await Usuario.create({
      nombreUsuario: USUARIO,
      nombreCompleto: 'Agente del Sistema',
      contrasenaHash,
      rol: 'Agente',
    });
    console.log('✅ Usuario administrador creado:');
    console.log(`   Usuario:    ${USUARIO}`);
    if (!process.env.ADMIN_PASS) console.log('   Contraseña: admin123  (cámbiala después de tu primer login)');
  }

  await mongoose.disconnect();
}

sembrar().catch((err) => {
  console.error('Error al sembrar datos:', err);
  process.exit(1);
});

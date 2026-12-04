const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const proyectoRoutes = require('./routes/proyectoRoutes');
const manzanaRoutes = require('./routes/manzanaRoutes');
const loteRoutes = require('./routes/loteRoutes');
const clienteRoutes = require('./routes/clienteRoutes');
const contratoRoutes = require('./routes/contratoRoutes');
const pagoRoutes = require('./routes/pagoRoutes');
const usuarioRoutes = require('./routes/usuarioRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const portalRoutes = require('./routes/portalRoutes');
const manejadorErrores = require('./middleware/manejadorErrores');
const limitarIntentos = require('./middleware/limitarIntentos');
const { cabecerasSeguras, sanitizarEntrada } = require('./middleware/seguridad');
const { origenesPermitidos } = require('./config/entorno');

const app = express();

// Detrás del proxy de Render/Netlify, así req.ip es la IP real del visitante
// (necesario para el límite de intentos del portal).
app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(cabecerasSeguras);

// CORS: solo el/los frontends indicados en CLIENT_URL (varios separados por coma).
// Sin CLIENT_URL (desarrollo) se permite cualquier origen.
const origenes = origenesPermitidos();
app.use(cors({
  origin: origenes.length ? (origen, cb) => cb(null, !origen || origenes.includes(origen)) : true,
}));
// El portal recibe comprobantes (imagen/PDF en base64), así que admite cuerpos más grandes.
// Va ANTES del parser global, que solo admite 100kb.
app.use('/api/portal', express.json({ limit: '6mb' }));
app.use(express.json());
app.use(sanitizarEntrada);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/api/salud', (_req, res) => {
  const bd = require('mongoose').connection.readyState === 1 ? 'conectada' : 'desconectada';
  res.json({ estado: 'ok', mensaje: 'API de Lotificadora funcionando', baseDeDatos: bd });
});

// Frena los intentos de adivinar contraseñas: 10 intentos fallidos cada 15 minutos por IP
app.use('/api/auth/login', limitarIntentos({ maximo: 10, soloFallos: true }));

app.use('/api/auth', authRoutes);
app.use('/api/proyectos', proyectoRoutes);
app.use('/api/manzanas', manzanaRoutes);
app.use('/api/lotes', loteRoutes);
app.use('/api/clientes', clienteRoutes);
app.use('/api/contratos', contratoRoutes);
app.use('/api/pagos', pagoRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/portal', portalRoutes); // ruta pública, sin login

app.use((req, res) => {
  res.status(404).json({ mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
});

app.use(manejadorErrores);

module.exports = app;

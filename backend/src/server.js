require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');

const { sequelize } = require('./models');
const authRoutes = require('./routes/auth.routes');
const apiRoutes = require('./routes/api.routes');
const { configurarSockets } = require('./sockets/realtime.socket');

const app = express();
const server = http.createServer(app);

// Detrás de nginx/Render/Vercel hay que confiar en el proxy; si no, el rate limit
// agrupa a todos los usuarios bajo la IP del proxy. Ej.: TRUST_PROXY=1
if (process.env.TRUST_PROXY) {
  const tp = process.env.TRUST_PROXY;
  app.set('trust proxy', /^\d+$/.test(tp) ? Number(tp) : tp);
}

const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(helmet());
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Rutas API v1
app.get('/api/v1/health', (req, res) => res.json({ status: 'ok', servicio: 'MenteClara API v1' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', apiRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// Manejador global de errores (incluye promesas rechazadas de rutas async)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: status < 500 ? err.message : 'Error interno del servidor' });
});

// Socket.IO para chat y señalización WebRTC
const io = new Server(server, {
  cors: { origin: allowedOrigin, methods: ['GET', 'POST'], credentials: true }
});
configurarSockets(io);

const PORT = process.env.PORT || 4000;

sequelize.authenticate()
  .then(() => {
    console.log('Conexión a MySQL establecida correctamente.');
    server.listen(PORT, () => console.log(`Servidor MenteClara ejecutándose en puerto ${PORT}`));
  })
  .catch((err) => {
    console.error('Error conectando a MySQL:', err.message);
    process.exit(1);
  });

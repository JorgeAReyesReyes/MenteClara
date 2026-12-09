const jwt = require('jsonwebtoken');
const { MensajeChat, Cita, Psicologo, Usuario } = require('../models');

const MAX_MENSAJE = 2000;

function configurarSockets(io) {
  // Autenticación: solo se aceptan conexiones con un access token JWT válido.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('No autenticado'));
    try {
      socket.data.usuario = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.data.salas = new Map(); // salaUuid -> citaId (solo salas autorizadas)
      next();
    } catch {
      next(new Error('Token inválido o expirado'));
    }
  });

  io.on('connection', (socket) => {
    const usuario = socket.data.usuario;

    // Autorización: solo el paciente o el psicólogo de una cita confirmada pueden entrar a su sala.
    socket.on('unirse_sala', async (payload, ack) => {
      const responder = typeof ack === 'function' ? ack : () => {};
      try {
        const salaUuid = payload?.salaUuid;
        if (typeof salaUuid !== 'string' || !salaUuid) return responder({ ok: false, error: 'Sala inválida' });

        const cita = await Cita.findOne({
          where: { sala_uuid: salaUuid },
          include: [{ model: Psicologo, as: 'psicologo', attributes: ['id', 'usuario_id'] }]
        });
        const participante = cita && (cita.paciente_id === usuario.id || cita.psicologo?.usuario_id === usuario.id);
        if (!participante || cita.estado !== 'confirmada') {
          return responder({ ok: false, error: 'No tienes acceso a esta sala' });
        }

        socket.data.salas.set(salaUuid, cita.id);
        socket.join(salaUuid);

        const previos = await MensajeChat.findAll({
          where: { cita_id: cita.id },
          include: [{ model: Usuario, as: 'remitente', attributes: ['nombre'] }],
          order: [['enviado_en', 'DESC']],
          limit: 100
        });
        const mensajes = previos.reverse().map((m) => ({
          remitenteNombre: m.remitente?.nombre || 'Participante',
          contenido: m.contenido,
          enviado_en: m.enviado_en
        }));

        responder({ ok: true, mensajes });
        // Se avisa a los demás DESPUÉS de que este cliente ya está listo para negociar WebRTC.
        socket.to(salaUuid).emit('usuario_conectado', { socketId: socket.id });
      } catch (e) {
        console.error('[Socket] Error al unirse a sala:', e.message);
        responder({ ok: false, error: 'No se pudo entrar a la sala' });
      }
    });

    // Mensajería en tiempo real: remitente y cita se toman del servidor, nunca del cliente.
    socket.on('enviar_mensaje', async (payload) => {
      const salaUuid = payload?.salaUuid;
      const citaId = socket.data.salas.get(salaUuid);
      const contenido = typeof payload?.contenido === 'string' ? payload.contenido.trim().slice(0, MAX_MENSAJE) : '';
      if (!citaId || !contenido) return;
      try {
        await MensajeChat.create({ cita_id: citaId, remitente_id: usuario.id, contenido });
      } catch (e) {
        console.error('[SocketChat] Error guardando mensaje:', e.message);
      }
      io.to(salaUuid).emit('nuevo_mensaje', {
        remitenteNombre: usuario.nombre,
        contenido,
        enviado_en: new Date().toISOString()
      });
    });

    // Señalización WebRTC: solo dentro de salas a las que el socket pertenece.
    const reenviar = (evento, campo) => {
      socket.on(evento, (payload) => {
        const salaUuid = payload?.salaUuid;
        if (!socket.data.salas.has(salaUuid) || !payload[campo]) return;
        socket.to(salaUuid).emit(evento, { [campo]: payload[campo] });
      });
    };
    reenviar('webrtc_offer', 'offer');
    reenviar('webrtc_answer', 'answer');
    reenviar('webrtc_ice_candidate', 'candidate');
  });
}

module.exports = { configurarSockets };

const express = require('express');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const { Op } = require('sequelize');
const { v4: uuidv4 } = require('uuid');
const {
  sequelize, Usuario, Psicologo, Disponibilidad, Cita,
  ResultadoTest, EstadoAnimo, Contenido, Ejercicio
} = require('../models');
const { verificarJWT, verificarRol } = require('../middlewares/auth.middleware');
const { evaluarTest } = require('../services/test.strategy');
const { validarTransicionCita } = require('../services/cita.state');
const { crearEventoCalendar } = require('../integrations/google.adapter');
const { enviarCorreoConfirmacion } = require('../integrations/resend.adapter');
const { obtenerCredencialesICE } = require('../integrations/metered.adapter');
const { buscarSonidos } = require('../integrations/freesound.adapter');
const { obtenerLineasCrisis } = require('../integrations/throughline.adapter');
const { envolverRouter } = require('../utils/asyncHandler');
const {
  esFechaValida, normalizarHora, horaAMinutos, minutosAHora, hoyEnMexico, ahoraEnMexicoMinutos
} = require('../utils/validators');
const {
  DURACION_CITA_MIN, slotDentroDeVentanas, generarSlots
} = require('../services/agenda');
const { validarEliminacionCuenta } = require('../services/cuenta');

const router = envolverRouter(express.Router());

// Nunca se exponen el token de Calendar ni el hash de contraseña en respuestas JSON.
const SIN_TOKEN = { exclude: ['google_calendar_token'] };
const ESTADOS_ACTIVOS = ['solicitada', 'confirmada'];

// Valida fecha/hora contra: fechas pasadas, disponibilidad del psicólogo y traslapes con otras citas.
// Devuelve { error: { status, mensaje } } o los datos normalizados { fecha, horaInicio, horaFin }.
async function validarHuecoCita({ psicologoId, fecha, horaInicioRaw, horaFinRaw, excluirCitaId }) {
  const fallo = (status, mensaje) => ({ error: { status, mensaje } });

  if (!esFechaValida(fecha) || fecha < hoyEnMexico()) {
    return fallo(400, 'La fecha debe tener formato AAAA-MM-DD y no puede estar en el pasado');
  }
  const horaInicio = normalizarHora(horaInicioRaw);
  if (!horaInicio) return fallo(400, 'Hora de inicio inválida');

  const ini = horaAMinutos(horaInicio);
  const horaFin = horaFinRaw ? normalizarHora(horaFinRaw) : minutosAHora(Math.min(ini + DURACION_CITA_MIN, 24 * 60 - 1));
  if (!horaFin || horaAMinutos(horaFin) <= ini) return fallo(400, 'La hora de fin debe ser posterior a la de inicio');
  const fin = horaAMinutos(horaFin);

  if (fecha === hoyEnMexico() && ini <= ahoraEnMexicoMinutos()) {
    return fallo(400, 'Ese horario ya pasó. Elige uno posterior');
  }

  const psicologo = await Psicologo.findOne({ where: { id: psicologoId, estado_validacion: 'aprobado' } });
  if (!psicologo) return fallo(404, 'Psicólogo no disponible');

  const diaSemana = new Date(`${fecha}T00:00:00Z`).getUTCDay(); // 0 = domingo, igual que la tabla
  const ventanas = await Disponibilidad.findAll({ where: { psicologo_id: psicologoId, dia_semana: diaSemana } });
  if (!slotDentroDeVentanas(ventanas, ini, fin)) {
    return fallo(409, 'El psicólogo no atiende en ese horario. Elige uno de los horarios disponibles');
  }

  const where = {
    psicologo_id: psicologoId,
    fecha,
    estado: { [Op.in]: ESTADOS_ACTIVOS },
    hora_inicio: { [Op.lt]: horaFin },
    hora_fin: { [Op.gt]: horaInicio }
  };
  if (excluirCitaId) where.id = { [Op.ne]: excluirCitaId };
  if (await Cita.findOne({ where })) return fallo(409, 'El horario seleccionado ya no está disponible');

  return { fecha, horaInicio, horaFin };
}

// --- PERFIL DE USUARIO ---
router.get('/usuarios/me', verificarJWT, async (req, res) => {
  const usuario = await Usuario.findByPk(req.usuario.id, {
    attributes: ['id', 'nombre', 'email', 'rol', 'avatar_url'],
    include: [{ model: Psicologo, as: 'perfilPsicologo', attributes: SIN_TOKEN }]
  });
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(usuario);
});

router.put('/usuarios/me', verificarJWT, async (req, res) => {
  const nombre = typeof req.body.nombre === 'string' ? req.body.nombre.trim() : '';
  if (nombre.length < 2 || nombre.length > 120) {
    return res.status(400).json({ error: 'El nombre debe tener entre 2 y 120 caracteres' });
  }
  await Usuario.update({ nombre }, { where: { id: req.usuario.id } });
  res.json({ mensaje: 'Perfil actualizado' });
});

// Eliminar la cuenta propia (pide contraseña; los datos se borran en cascada por las llaves foráneas).
const limiteEliminar = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Demasiados intentos, intenta más tarde.' }
});

router.delete('/usuarios/me', verificarJWT, limiteEliminar, async (req, res) => {
  const usuario = await Usuario.findByPk(req.usuario.id);
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });

  const { password, confirmacion } = req.body || {};
  if (usuario.password_hash) {
    const coincide = typeof password === 'string' && await bcrypt.compare(password, usuario.password_hash);
    if (!coincide) return res.status(403).json({ error: 'Contraseña incorrecta' });
  } else if (confirmacion !== 'ELIMINAR') {
    // Cuentas creadas con Google no tienen contraseña
    return res.status(400).json({ error: 'Escribe ELIMINAR para confirmar' });
  }

  let citasActivas = 0;
  if (usuario.rol === 'psicologo') {
    const perfil = await Psicologo.findOne({ where: { usuario_id: usuario.id } });
    if (perfil) {
      citasActivas = await Cita.count({ where: { psicologo_id: perfil.id, estado: { [Op.in]: ESTADOS_ACTIVOS } } });
    }
  }
  const problema = validarEliminacionCuenta({ rol: usuario.rol, citasActivas });
  if (problema) return res.status(problema.status).json({ error: problema.mensaje });

  await usuario.destroy();
  res.json({ mensaje: 'Cuenta eliminada correctamente' });
});

// --- PSICÓLOGOS Y DISPONIBILIDAD ---
router.get('/psicologos', async (req, res) => {
  const lista = await Psicologo.findAll({
    where: { estado_validacion: 'aprobado' },
    attributes: SIN_TOKEN,
    include: [
      { model: Usuario, as: 'usuario', attributes: ['id', 'nombre', 'avatar_url'] },
      { model: Disponibilidad, as: 'disponibilidades' }
    ]
  });
  res.json(lista);
});

// Disponibilidad semanal del psicólogo autenticado (ventanas en las que acepta citas)
router.get('/psicologos/me/disponibilidad', verificarJWT, verificarRol('psicologo'), async (req, res) => {
  const perfil = await Psicologo.findOne({ where: { usuario_id: req.usuario.id } });
  if (!perfil) return res.status(404).json({ error: 'Perfil de psicólogo no encontrado' });
  const ventanas = await Disponibilidad.findAll({
    where: { psicologo_id: perfil.id },
    order: [['dia_semana', 'ASC'], ['hora_inicio', 'ASC']]
  });
  res.json(ventanas);
});

router.put('/psicologos/me/disponibilidad', verificarJWT, verificarRol('psicologo'), async (req, res) => {
  const perfil = await Psicologo.findOne({ where: { usuario_id: req.usuario.id } });
  if (!perfil) return res.status(404).json({ error: 'Perfil de psicólogo no encontrado' });

  const entrada = req.body.ventanas;
  if (!Array.isArray(entrada) || entrada.length > 50) {
    return res.status(400).json({ error: 'Envía un arreglo "ventanas" con máximo 50 elementos' });
  }
  const ventanas = [];
  for (const v of entrada) {
    const dia = Number(v?.dia_semana);
    const inicio = normalizarHora(v?.hora_inicio);
    const fin = normalizarHora(v?.hora_fin);
    if (!Number.isInteger(dia) || dia < 0 || dia > 6 || !inicio || !fin) {
      return res.status(400).json({ error: 'Cada ventana necesita día (0-6), hora de inicio y hora de fin válidas' });
    }
    if (horaAMinutos(fin) - horaAMinutos(inicio) < DURACION_CITA_MIN) {
      return res.status(400).json({ error: 'Cada ventana debe durar al menos 1 hora' });
    }
    ventanas.push({ psicologo_id: perfil.id, dia_semana: dia, hora_inicio: inicio, hora_fin: fin });
  }

  await sequelize.transaction(async (t) => {
    await Disponibilidad.destroy({ where: { psicologo_id: perfil.id }, transaction: t });
    if (ventanas.length) await Disponibilidad.bulkCreate(ventanas, { transaction: t });
  });
  res.json({ mensaje: 'Disponibilidad actualizada', ventanas: ventanas.length });
});

// Huecos libres de un psicólogo para los próximos N días (ya descuenta citas activas y horas pasadas).
router.get('/psicologos/:id/horarios', async (req, res) => {
  const psicologoId = Number(req.params.id);
  if (!Number.isInteger(psicologoId) || psicologoId <= 0) return res.status(400).json({ error: 'Psicólogo inválido' });
  const psicologo = await Psicologo.findOne({ where: { id: psicologoId, estado_validacion: 'aprobado' } });
  if (!psicologo) return res.status(404).json({ error: 'Psicólogo no disponible' });

  const dias = Math.min(Math.max(Number(req.query.dias) || 14, 1), 30);
  const hoy = hoyEnMexico();
  const fechas = Array.from({ length: dias }, (_, i) => {
    const d = new Date(`${hoy}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });

  const [ventanas, citas] = await Promise.all([
    Disponibilidad.findAll({ where: { psicologo_id: psicologoId } }),
    Cita.findAll({
      where: {
        psicologo_id: psicologoId,
        estado: { [Op.in]: ESTADOS_ACTIVOS },
        fecha: { [Op.between]: [fechas[0], fechas[fechas.length - 1]] }
      },
      attributes: ['fecha', 'hora_inicio', 'hora_fin']
    })
  ]);

  const resultado = [];
  for (const fecha of fechas) {
    const diaSemana = new Date(`${fecha}T00:00:00Z`).getUTCDay();
    const slots = generarSlots({
      ventanas: ventanas.filter((v) => v.dia_semana === diaSemana),
      ocupadas: citas.filter((c) => c.fecha === fecha),
      despuesDeMin: fecha === hoy ? ahoraEnMexicoMinutos() : -1
    });
    if (slots.length) resultado.push({ fecha, dia_semana: diaSemana, slots });
  }
  res.json({ psicologo_id: psicologoId, duracion_minutos: DURACION_CITA_MIN, dias: resultado });
});

router.get('/psicologos/:id/disponibilidad', async (req, res) => {
  const horarios = await Disponibilidad.findAll({ where: { psicologo_id: req.params.id } });
  res.json(horarios);
});

// --- CITAS ---
router.post('/citas', verificarJWT, verificarRol('usuario'), async (req, res) => {
  const psicologoId = Number(req.body.psicologo_id);
  if (!Number.isInteger(psicologoId) || psicologoId <= 0) {
    return res.status(400).json({ error: 'Psicólogo inválido' });
  }
  const { fecha, motivo } = req.body;
  const hueco = await validarHuecoCita({
    psicologoId,
    fecha,
    horaInicioRaw: req.body.hora_inicio,
    horaFinRaw: req.body.hora_fin
  });
  if (hueco.error) return res.status(hueco.error.status).json({ error: hueco.error.mensaje });

  const cita = await Cita.create({
    paciente_id: req.usuario.id,
    psicologo_id: psicologoId,
    fecha: hueco.fecha,
    hora_inicio: hueco.horaInicio,
    hora_fin: hueco.horaFin,
    motivo: typeof motivo === 'string' ? motivo.trim().slice(0, 255) : null,
    sala_uuid: uuidv4()
  });
  res.status(201).json(cita);
});

// El paciente cambia fecha/hora de su cita; vuelve a quedar "solicitada" para que el psicólogo la reconfirme.
router.patch('/citas/:id/reprogramar', verificarJWT, verificarRol('usuario'), async (req, res) => {
  const cita = await Cita.findByPk(req.params.id);
  if (!cita) return res.status(404).json({ error: 'Cita no encontrada' });
  if (cita.paciente_id !== req.usuario.id) return res.status(403).json({ error: 'No tienes acceso a esta cita' });
  if (!ESTADOS_ACTIVOS.includes(cita.estado)) {
    return res.status(409).json({ error: 'Solo se pueden reprogramar citas solicitadas o confirmadas' });
  }
  const hueco = await validarHuecoCita({
    psicologoId: cita.psicologo_id,
    fecha: req.body.fecha,
    horaInicioRaw: req.body.hora_inicio,
    horaFinRaw: req.body.hora_fin,
    excluirCitaId: cita.id
  });
  if (hueco.error) return res.status(hueco.error.status).json({ error: hueco.error.mensaje });

  cita.fecha = hueco.fecha;
  cita.hora_inicio = hueco.horaInicio;
  cita.hora_fin = hueco.horaFin;
  cita.estado = 'solicitada';
  cita.google_event_id = null;
  await cita.save();
  res.json(cita);
});

router.get('/citas/mias', verificarJWT, async (req, res) => {
  if (req.usuario.rol === 'psicologo') {
    const perfil = await Psicologo.findOne({ where: { usuario_id: req.usuario.id } });
    if (!perfil) return res.json([]);
    const citas = await Cita.findAll({
      where: { psicologo_id: perfil.id },
      include: [{ model: Usuario, as: 'paciente', attributes: ['id', 'nombre', 'email'] }],
      order: [['fecha', 'ASC'], ['hora_inicio', 'ASC']]
    });
    return res.json(citas);
  }
  const citas = await Cita.findAll({
    where: { paciente_id: req.usuario.id },
    include: [{
      model: Psicologo,
      as: 'psicologo',
      attributes: SIN_TOKEN,
      include: [{ model: Usuario, as: 'usuario', attributes: ['nombre'] }]
    }],
    order: [['fecha', 'ASC'], ['hora_inicio', 'ASC']]
  });
  res.json(citas);
});

router.patch('/citas/:id/estado', verificarJWT, async (req, res) => {
  const { estado } = req.body;
  const cita = await Cita.findByPk(req.params.id, {
    include: [
      { model: Usuario, as: 'paciente', attributes: ['id', 'nombre', 'email'] },
      {
        model: Psicologo,
        as: 'psicologo',
        attributes: ['id', 'usuario_id', 'google_calendar_token'],
        include: [{ model: Usuario, as: 'usuario', attributes: ['id', 'nombre'] }]
      }
    ]
  });
  if (!cita) return res.status(404).json({ error: 'Cita no encontrada' });
  const esParticipante = req.usuario.rol === 'administrador' ||
    (req.usuario.rol === 'usuario' && cita.paciente_id === req.usuario.id) ||
    (req.usuario.rol === 'psicologo' && cita.psicologo?.usuario_id === req.usuario.id);
  if (!esParticipante) return res.status(403).json({ error: 'No tienes acceso a esta cita' });

  if (!validarTransicionCita(cita.estado, estado, req.usuario.rol)) {
    return res.status(409).json({ error: `Transición inválida de '${cita.estado}' a '${estado}' para el rol '${req.usuario.rol}'` });
  }

  cita.estado = estado;
  if (estado === 'confirmada') {
    const eventId = await crearEventoCalendar(cita.psicologo?.google_calendar_token, {
      fecha: cita.fecha,
      horaInicio: cita.hora_inicio,
      horaFin: cita.hora_fin
    });
    if (eventId) cita.google_event_id = eventId;

    await enviarCorreoConfirmacion({
      destinatario: cita.paciente.email,
      nombre: cita.paciente.nombre,
      fecha: cita.fecha,
      hora: cita.hora_inicio,
      enlaceSala: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/sala/${cita.sala_uuid}`
    });
  }

  await cita.save();
  // Se responde con la cita "limpia": antes se serializaba el include completo
  // (hash de contraseña del paciente y token de Calendar del psicólogo).
  res.json(await Cita.findByPk(cita.id));
});

// --- TESTS Y ESTADO DE ÁNIMO ---
router.post('/tests/:tipo/resultado', verificarJWT, async (req, res) => {
  try {
    const { respuestas } = req.body;
    const evaluacion = evaluarTest(req.params.tipo, respuestas);
    const registro = await ResultadoTest.create({
      usuario_id: req.usuario.id,
      tipo_test: req.params.tipo,
      puntaje: evaluacion.puntaje,
      nivel: evaluacion.nivel,
      recomendacion: evaluacion.recomendacion
    });
    res.status(201).json({ ...evaluacion, registro });
  } catch (err) {
    res.status(400).json({ error: err.message || 'No se pudo evaluar el test' });
  }
});

router.get('/estado-animo', verificarJWT, async (req, res) => {
  const historial = await EstadoAnimo.findAll({
    where: { usuario_id: req.usuario.id },
    order: [['fecha', 'ASC']]
  });
  res.json(historial);
});

router.post('/estado-animo', verificarJWT, async (req, res) => {
  const { etiqueta, nota, fecha } = req.body;
  const nivel = Number(req.body.nivel);
  if (!Number.isInteger(nivel) || nivel < 1 || nivel > 5) {
    return res.status(400).json({ error: 'El nivel debe ser un entero entre 1 y 5' });
  }
  if (typeof etiqueta !== 'string' || !etiqueta.trim() || etiqueta.length > 50) {
    return res.status(400).json({ error: 'La emoción principal es obligatoria (máx. 50 caracteres)' });
  }
  if (fecha !== undefined && !esFechaValida(fecha)) {
    return res.status(400).json({ error: 'Fecha inválida' });
  }
  const registro = await EstadoAnimo.create({
    usuario_id: req.usuario.id,
    nivel,
    etiqueta: etiqueta.trim(),
    nota: typeof nota === 'string' ? nota.slice(0, 255) : null,
    fecha: fecha || hoyEnMexico()
  });
  res.status(201).json(registro);
});

// --- CONTENIDO, EJERCICIOS, SONIDOS Y AYUDA ---
router.get('/contenido', async (req, res) => {
  const where = { publicado: true };
  if (req.query.categoria) where.categoria = req.query.categoria;
  const articulos = await Contenido.findAll({ where, order: [['created_at', 'DESC']] });
  res.json(articulos);
});

router.get('/ejercicios', async (req, res) => {
  const ejercicios = await Ejercicio.findAll();
  res.json(ejercicios);
});

router.get('/sonidos', async (req, res) => {
  const sonidos = await buscarSonidos(req.query.q || 'rain');
  res.json(sonidos);
});

router.get('/ayuda/lineas', async (req, res) => {
  const lineas = await obtenerLineasCrisis(req.query.pais || 'MX');
  res.json(lineas);
});

router.get('/videollamada/ice', verificarJWT, async (req, res) => {
  const iceServers = await obtenerCredencialesICE();
  res.json({ iceServers });
});

// --- ADMINISTRACIÓN ---
router.get('/admin/psicologos/pendientes', verificarJWT, verificarRol('administrador'), async (req, res) => {
  const pendientes = await Psicologo.findAll({
    where: { estado_validacion: 'pendiente' },
    attributes: SIN_TOKEN,
    include: [{ model: Usuario, as: 'usuario', attributes: ['id', 'nombre', 'email'] }]
  });
  res.json(pendientes);
});

router.patch('/admin/psicologos/:id/validar', verificarJWT, verificarRol('administrador'), async (req, res) => {
  const { estado_validacion } = req.body;
  if (!['pendiente', 'aprobado', 'rechazado'].includes(estado_validacion)) {
    return res.status(400).json({ error: 'Estado de validación inválido' });
  }
  const [filas] = await Psicologo.update({ estado_validacion }, { where: { id: req.params.id } });
  if (!filas) return res.status(404).json({ error: 'Psicólogo no encontrado' });
  res.json({ mensaje: 'Estado de psicólogo actualizado' });
});

router.post('/contenido', verificarJWT, verificarRol('administrador'), async (req, res) => {
  const { titulo, categoria, resumen, cuerpo, publicado } = req.body;
  try {
    const nuevo = await Contenido.create({ titulo, categoria, resumen, cuerpo, publicado, autor_id: req.usuario.id });
    res.status(201).json(nuevo);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') {
      return res.status(400).json({ error: 'Datos de contenido inválidos', detalle: err.errors.map((e) => e.message) });
    }
    throw err;
  }
});

router.delete('/contenido/:id', verificarJWT, verificarRol('administrador'), async (req, res) => {
  await Contenido.destroy({ where: { id: req.params.id } });
  res.json({ mensaje: 'Contenido eliminado' });
});

router.get('/admin/estadisticas', verificarJWT, verificarRol('administrador'), async (req, res) => {
  const [usuarios, psicologos, citas, tests] = await Promise.all([
    Usuario.count({ where: { rol: 'usuario' } }),
    Psicologo.count({ where: { estado_validacion: 'aprobado' } }),
    Cita.count(),
    ResultadoTest.count()
  ]);
  res.json({ usuarios, psicologos, citas, tests });
});

module.exports = router;

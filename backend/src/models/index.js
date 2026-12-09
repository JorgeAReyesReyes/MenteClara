const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Usuario = sequelize.define('Usuario', {
  nombre: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
  password_hash: { type: DataTypes.STRING(255), allowNull: true },
  google_id: { type: DataTypes.STRING(100), allowNull: true, unique: true },
  rol: { type: DataTypes.ENUM('usuario', 'psicologo', 'administrador'), defaultValue: 'usuario' },
  avatar_url: { type: DataTypes.STRING(255), allowNull: true },
  activo: { type: DataTypes.BOOLEAN, defaultValue: true }
}, { tableName: 'usuarios' });

const Psicologo = sequelize.define('Psicologo', {
  usuario_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  cedula_profesional: { type: DataTypes.STRING(50), allowNull: false },
  especialidad: { type: DataTypes.STRING(120), allowNull: false },
  biografia: { type: DataTypes.TEXT, allowNull: true },
  anios_experiencia: { type: DataTypes.INTEGER, defaultValue: 1 },
  estado_validacion: { type: DataTypes.ENUM('pendiente', 'aprobado', 'rechazado'), defaultValue: 'pendiente' },
  google_calendar_token: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'psicologos' });

const Disponibilidad = sequelize.define('Disponibilidad', {
  psicologo_id: { type: DataTypes.INTEGER, allowNull: false },
  dia_semana: { type: DataTypes.TINYINT, allowNull: false },
  hora_inicio: { type: DataTypes.TIME, allowNull: false },
  hora_fin: { type: DataTypes.TIME, allowNull: false }
}, { tableName: 'disponibilidades', timestamps: false });

const Cita = sequelize.define('Cita', {
  paciente_id: { type: DataTypes.INTEGER, allowNull: false },
  psicologo_id: { type: DataTypes.INTEGER, allowNull: false },
  fecha: { type: DataTypes.DATEONLY, allowNull: false },
  hora_inicio: { type: DataTypes.TIME, allowNull: false },
  hora_fin: { type: DataTypes.TIME, allowNull: false },
  motivo: { type: DataTypes.STRING(255), allowNull: true },
  estado: { type: DataTypes.ENUM('solicitada', 'confirmada', 'completada', 'cancelada'), defaultValue: 'solicitada' },
  google_event_id: { type: DataTypes.STRING(255), allowNull: true },
  sala_uuid: { type: DataTypes.STRING(64), allowNull: false, unique: true }
}, { tableName: 'citas' });

const MensajeChat = sequelize.define('MensajeChat', {
  cita_id: { type: DataTypes.INTEGER, allowNull: false },
  remitente_id: { type: DataTypes.INTEGER, allowNull: false },
  contenido: { type: DataTypes.TEXT, allowNull: false },
  enviado_en: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { tableName: 'mensajes_chat', timestamps: false });

const ResultadoTest = sequelize.define('ResultadoTest', {
  usuario_id: { type: DataTypes.INTEGER, allowNull: false },
  tipo_test: { type: DataTypes.STRING(50), allowNull: false },
  puntaje: { type: DataTypes.INTEGER, allowNull: false },
  nivel: { type: DataTypes.STRING(50), allowNull: false },
  recomendacion: { type: DataTypes.TEXT, allowNull: false },
  realizado_en: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { tableName: 'resultados_tests', timestamps: false });

const EstadoAnimo = sequelize.define('EstadoAnimo', {
  usuario_id: { type: DataTypes.INTEGER, allowNull: false },
  nivel: { type: DataTypes.TINYINT, allowNull: false },
  etiqueta: { type: DataTypes.STRING(50), allowNull: false },
  nota: { type: DataTypes.STRING(255), allowNull: true },
  fecha: { type: DataTypes.DATEONLY, allowNull: false }
}, { tableName: 'estados_animo', updatedAt: false });

const Contenido = sequelize.define('Contenido', {
  titulo: { type: DataTypes.STRING(200), allowNull: false },
  categoria: { type: DataTypes.ENUM('ansiedad', 'estres', 'mindfulness', 'habitos', 'autoestima'), allowNull: false },
  resumen: { type: DataTypes.STRING(300), allowNull: false },
  cuerpo: { type: DataTypes.TEXT, allowNull: false },
  autor_id: { type: DataTypes.INTEGER, allowNull: true },
  publicado: { type: DataTypes.BOOLEAN, defaultValue: true }
}, { tableName: 'contenidos' });

const Ejercicio = sequelize.define('Ejercicio', {
  titulo: { type: DataTypes.STRING(150), allowNull: false },
  tipo: { type: DataTypes.ENUM('respiracion', 'relajacion', 'mindfulness'), allowNull: false },
  descripcion: { type: DataTypes.TEXT, allowNull: false },
  // MariaDB guarda JSON como texto y Sequelize lo devuelve como string: se parsea aquí para que
  // el frontend siempre reciba un arreglo (funciona igual en MySQL 8 y MariaDB).
  fases_json: {
    type: DataTypes.JSON,
    allowNull: false,
    get() {
      const valor = this.getDataValue('fases_json');
      if (typeof valor === 'string') {
        try { return JSON.parse(valor); } catch { return []; }
      }
      return valor;
    }
  },
  ciclos_recomendados: { type: DataTypes.INTEGER, defaultValue: 4 }
}, { tableName: 'ejercicios', timestamps: false });

const LineaAyuda = sequelize.define('LineaAyuda', {
  pais: { type: DataTypes.STRING(10), defaultValue: 'MX' },
  nombre: { type: DataTypes.STRING(150), allowNull: false },
  telefono: { type: DataTypes.STRING(50), allowNull: false },
  horario: { type: DataTypes.STRING(100), allowNull: false },
  descripcion: { type: DataTypes.STRING(255), allowNull: true }
}, { tableName: 'lineas_ayuda', timestamps: false });

// Relaciones
Usuario.hasOne(Psicologo, { foreignKey: 'usuario_id', as: 'perfilPsicologo' });
Psicologo.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'usuario' });

Psicologo.hasMany(Disponibilidad, { foreignKey: 'psicologo_id', as: 'disponibilidades' });
Disponibilidad.belongsTo(Psicologo, { foreignKey: 'psicologo_id' });

Usuario.hasMany(Cita, { foreignKey: 'paciente_id', as: 'citasPaciente' });
Cita.belongsTo(Usuario, { foreignKey: 'paciente_id', as: 'paciente' });

Psicologo.hasMany(Cita, { foreignKey: 'psicologo_id', as: 'citasPsicologo' });
Cita.belongsTo(Psicologo, { foreignKey: 'psicologo_id', as: 'psicologo' });

Cita.hasMany(MensajeChat, { foreignKey: 'cita_id', as: 'mensajes' });
MensajeChat.belongsTo(Cita, { foreignKey: 'cita_id' });
MensajeChat.belongsTo(Usuario, { foreignKey: 'remitente_id', as: 'remitente' });

module.exports = {
  sequelize,
  Usuario,
  Psicologo,
  Disponibilidad,
  Cita,
  MensajeChat,
  ResultadoTest,
  EstadoAnimo,
  Contenido,
  Ejercicio,
  LineaAyuda
};

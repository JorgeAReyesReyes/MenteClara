const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HORA_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

function esEmailValido(email) {
  return typeof email === 'string' && email.length <= 150 && EMAIL_REGEX.test(email.trim());
}

// Política de contraseña: más de 8 caracteres (mínimo 9), al menos una mayúscula y al menos un número.
// Máximo 72 porque bcrypt ignora lo que pase de esa longitud. Para exigir "8 o más", cambia PASSWORD_MIN a 8.
const PASSWORD_MIN = 9;
const PASSWORD_MAX = 72;
const MENSAJE_PASSWORD =
  'La contraseña debe tener más de 8 caracteres (mínimo 9), al menos una letra mayúscula y al menos un número';

function esPasswordSegura(password) {
  return typeof password === 'string' &&
    password.length >= PASSWORD_MIN &&
    password.length <= PASSWORD_MAX &&
    /\p{Lu}/u.test(password) &&
    /\d/.test(password);
}

function esFechaValida(fecha) {
  if (typeof fecha !== 'string' || !FECHA_REGEX.test(fecha)) return false;
  const d = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === fecha;
}

// Devuelve "HH:MM:SS" o null si no es una hora válida.
function normalizarHora(hora) {
  if (typeof hora !== 'string') return null;
  const m = HORA_REGEX.exec(hora.trim());
  return m ? `${m[1]}:${m[2]}:${m[3] || '00'}` : null;
}

function horaAMinutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function minutosAHora(min) {
  const h = String(Math.floor(min / 60)).padStart(2, '0');
  const m = String(min % 60).padStart(2, '0');
  return `${h}:${m}:00`;
}

// Fecha de hoy (YYYY-MM-DD) en la zona horaria de la plataforma.
function hoyEnMexico() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
}

// Minutos transcurridos del día (0-1439) en la zona horaria de la plataforma.
function ahoraEnMexicoMinutos() {
  const [h, m] = new Date()
    .toLocaleTimeString('en-GB', { timeZone: 'America/Mexico_City', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' })
    .split(':')
    .map(Number);
  return h * 60 + m;
}

function escaparHtml(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

module.exports = {
  esEmailValido, esPasswordSegura, MENSAJE_PASSWORD, esFechaValida, normalizarHora, horaAMinutos, minutosAHora, hoyEnMexico, ahoraEnMexicoMinutos, escaparHtml
};

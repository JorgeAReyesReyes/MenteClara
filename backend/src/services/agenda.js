// Lógica pura de agenda (sin base de datos): fácil de probar.
const { horaAMinutos, minutosAHora } = require('../utils/validators');

const DURACION_CITA_MIN = 60;

// ¿Alguna cita ocupada se cruza con [ini, fin) (en minutos)?
function hayTraslape(ocupadas, ini, fin) {
  return ocupadas.some((o) => horaAMinutos(o.hora_inicio) < fin && horaAMinutos(o.hora_fin) > ini);
}

// ¿El rango [ini, fin] cabe completo dentro de alguna ventana de disponibilidad?
function slotDentroDeVentanas(ventanas, ini, fin) {
  return ventanas.some((v) => horaAMinutos(v.hora_inicio) <= ini && horaAMinutos(v.hora_fin) >= fin);
}

// Genera los huecos libres de un día. `despuesDeMin`: solo huecos que empiecen después de ese minuto
// (se usa para ocultar horas que ya pasaron el día de hoy; -1 = sin restricción).
function generarSlots({ ventanas, ocupadas = [], despuesDeMin = -1, duracion = DURACION_CITA_MIN }) {
  const inicios = new Set();
  for (const v of ventanas) {
    const fin = horaAMinutos(v.hora_fin);
    for (let ini = horaAMinutos(v.hora_inicio); ini + duracion <= fin; ini += duracion) {
      if (ini > despuesDeMin && !hayTraslape(ocupadas, ini, ini + duracion)) inicios.add(ini);
    }
  }
  return [...inicios]
    .sort((a, b) => a - b)
    .map((ini) => ({ hora_inicio: minutosAHora(ini), hora_fin: minutosAHora(ini + duracion) }));
}

module.exports = { DURACION_CITA_MIN, hayTraslape, slotDentroDeVentanas, generarSlots };

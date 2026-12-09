import { useEffect, useState } from 'react';
import api from '../api/axiosClient';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const hhmm = (hora) => String(hora || '').slice(0, 5);

// El psicólogo define en qué días y horas acepta citas.
export default function DisponibilidadEditor() {
  const [ventanas, setVentanas] = useState([]);
  const [mensaje, setMensaje] = useState(null); // { tipo: 'ok' | 'error', texto }
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api.get('/psicologos/me/disponibilidad')
      .then(({ data }) => setVentanas(data.map((v) => ({
        dia_semana: v.dia_semana, hora_inicio: hhmm(v.hora_inicio), hora_fin: hhmm(v.hora_fin)
      }))))
      .catch(() => setMensaje({ tipo: 'error', texto: 'No se pudo cargar tu disponibilidad' }));
  }, []);

  const cambiar = (i, campo, valor) =>
    setVentanas((prev) => prev.map((v, idx) => (idx === i ? { ...v, [campo]: campo === 'dia_semana' ? Number(valor) : valor } : v)));

  const agregar = () =>
    setVentanas((prev) => [...prev, { dia_semana: 1, hora_inicio: '09:00', hora_fin: '13:00' }]);

  const quitar = (i) => setVentanas((prev) => prev.filter((_, idx) => idx !== i));

  const guardar = async () => {
    setGuardando(true);
    setMensaje(null);
    try {
      await api.put('/psicologos/me/disponibilidad', { ventanas });
      setMensaje({ tipo: 'ok', texto: 'Disponibilidad guardada. Los pacientes ya ven estos horarios.' });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.response?.data?.error || 'No se pudo guardar' });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border space-y-4">
      <div>
        <h2 className="font-bold text-lg">Mi disponibilidad semanal</h2>
        <p className="text-sm text-slate-500">
          Define los bloques en los que recibes citas. Se ofrecen sesiones de 1 hora dentro de cada bloque. Solo los psicólogos aprobados por el administrador aparecen en el directorio.
        </p>
      </div>

      {ventanas.length === 0 && <p className="text-sm text-slate-500">Aún no tienes horarios. Agrega un bloque.</p>}

      <div className="space-y-2">
        {ventanas.map((v, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <select aria-label="Día" className="border rounded-lg px-2 py-1.5 text-sm" value={v.dia_semana} onChange={(e) => cambiar(i, 'dia_semana', e.target.value)}>
              {DIAS.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
            </select>
            <input aria-label="Hora de inicio" type="time" className="border rounded-lg px-2 py-1.5 text-sm" value={v.hora_inicio} onChange={(e) => cambiar(i, 'hora_inicio', e.target.value)} />
            <span className="text-sm text-slate-500">a</span>
            <input aria-label="Hora de fin" type="time" className="border rounded-lg px-2 py-1.5 text-sm" value={v.hora_fin} onChange={(e) => cambiar(i, 'hora_fin', e.target.value)} />
            <button type="button" onClick={() => quitar(i)} className="text-sm text-rose-600 hover:underline">Quitar</button>
          </div>
        ))}
      </div>

      {mensaje && (
        <div className={`text-sm p-3 rounded-lg ${mensaje.tipo === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>{mensaje.texto}</div>
      )}

      <div className="flex gap-3">
        <button type="button" onClick={agregar} className="border border-slate-300 px-4 py-2 rounded-lg text-sm">+ Agregar bloque</button>
        <button type="button" onClick={guardar} disabled={guardando} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
          {guardando ? 'Guardando…' : 'Guardar disponibilidad'}
        </button>
      </div>
    </div>
  );
}

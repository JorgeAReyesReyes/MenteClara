import { useEffect, useState } from 'react';
import api from '../api/axiosClient';

const etiquetaDia = (fecha) =>
  new Date(`${fecha}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
const hhmm = (hora) => String(hora || '').slice(0, 5);

// Muestra los días con horarios libres de un psicólogo y deja elegir uno.
// valor: { fecha, hora_inicio } | null     onChange({ fecha, hora_inicio })
export default function SelectorHorario({ psicologoId, valor, onChange }) {
  const [dias, setDias] = useState([]);
  const [diaActivo, setDiaActivo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError('');
    api.get(`/psicologos/${psicologoId}/horarios?dias=21`)
      .then(({ data }) => {
        if (!vigente) return;
        const lista = Array.isArray(data.dias) ? data.dias : [];
        setDias(lista);
        setDiaActivo(lista[0]?.fecha || null);
      })
      .catch((err) => vigente && setError(err.response?.data?.error || 'No se pudieron cargar los horarios'))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [psicologoId]);

  if (cargando) return <p className="text-sm text-slate-500">Cargando horarios disponibles…</p>;
  if (error) return <p className="text-sm text-rose-700">{error}</p>;
  if (dias.length === 0) {
    return (
      <p className="text-sm text-slate-600 bg-slate-100 rounded-lg p-3">
        Este psicólogo no tiene horarios libres en los próximos 21 días.
      </p>
    );
  }

  const dia = dias.find((d) => d.fecha === diaActivo) || dias[0];

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium mb-2">1. Elige un día</p>
        <div className="flex flex-wrap gap-2">
          {dias.map((d) => (
            <button
              type="button"
              key={d.fecha}
              onClick={() => setDiaActivo(d.fecha)}
              className={`px-3 py-1.5 rounded-lg border text-sm capitalize ${dia.fecha === d.fecha ? 'bg-sky-600 text-white border-sky-600' : 'bg-white border-slate-200'}`}
            >
              {etiquetaDia(d.fecha)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-medium mb-2">2. Elige una hora (sesión de 1 hora)</p>
        <div className="flex flex-wrap gap-2">
          {dia.slots.map((s) => {
            const elegido = valor?.fecha === dia.fecha && valor?.hora_inicio === s.hora_inicio;
            return (
              <button
                type="button"
                key={s.hora_inicio}
                onClick={() => onChange({ fecha: dia.fecha, hora_inicio: s.hora_inicio })}
                className={`px-3 py-1.5 rounded-lg border text-sm ${elegido ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-slate-200'}`}
              >
                {hhmm(s.hora_inicio)} – {hhmm(s.hora_fin)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

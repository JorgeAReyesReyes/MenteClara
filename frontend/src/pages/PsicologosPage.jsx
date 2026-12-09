import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import SelectorHorario from '../components/SelectorHorario';

// Perfiles ficticios solo para ilustrar el directorio: no reciben citas.
const perfilesDemo = [
  { id: 'demo-1', usuario: { nombre: 'Dra. Valeria Ríos' }, especialidad: 'Ansiedad y manejo del estrés', biografia: 'Perfil ficticio para mostrar cómo se vería una ficha profesional dentro de MenteClara.', demo: true },
  { id: 'demo-2', usuario: { nombre: 'Mtro. Daniel Herrera' }, especialidad: 'Acompañamiento a jóvenes y estudiantes', biografia: 'Perfil ficticio de demostración. No representa a un profesional disponible para consulta.', demo: true },
  { id: 'demo-3', usuario: { nombre: 'Dra. Mariana Solís' }, especialidad: 'Autoestima y habilidades emocionales', biografia: 'Perfil ficticio para pruebas de interfaz y presentación del directorio.', demo: true }
];

const formatoFecha = (fecha) =>
  new Date(`${fecha}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

export default function PsicologosPage() {
  const { usuario } = useAuth();
  const [psicologos, setPsicologos] = useState(perfilesDemo);
  const [elegido, setElegido] = useState(null); // psicólogo con el que se agenda
  const [hueco, setHueco] = useState(null); // { fecha, hora_inicio }
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null); // { tipo: 'ok' | 'error', texto }
  const [refresco, setRefresco] = useState(0); // fuerza recargar los horarios tras un conflicto

  useEffect(() => {
    api.get('/psicologos')
      .then(({ data }) => setPsicologos([...(Array.isArray(data) ? data : []), ...perfilesDemo]))
      .catch(() => setPsicologos(perfilesDemo));
  }, []);

  const abrirAgenda = (p) => {
    setElegido(p);
    setHueco(null);
    setMotivo('');
    setAviso(null);
  };

  const agendar = async (e) => {
    e.preventDefault();
    if (!hueco) {
      setAviso({ tipo: 'error', texto: 'Elige un día y una hora disponibles.' });
      return;
    }
    setEnviando(true);
    setAviso(null);
    try {
      await api.post('/citas', { psicologo_id: elegido.id, ...hueco, motivo });
      setAviso({ tipo: 'ok', texto: `Cita solicitada para el ${formatoFecha(hueco.fecha)} a las ${hueco.hora_inicio.slice(0, 5)}. El psicólogo debe confirmarla.` });
      setElegido(null);
      setHueco(null);
      setMotivo('');
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.response?.data?.error || 'No se pudo agendar la cita' });
      setHueco(null);
      setRefresco((n) => n + 1);
    } finally {
      setEnviando(false);
    }
  };

  const formRef = useRef(null);
  useEffect(() => {
    if (elegido && formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [elegido]);

  const puedeAgendar = usuario?.rol === 'usuario';

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <p className="text-emerald-700 font-semibold text-sm">ACOMPAÑAMIENTO PROFESIONAL</p>
      <h1 className="text-3xl font-bold mb-3">Directorio de psicólogos</h1>

      <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 mb-6 text-sm">
        <strong>Perfiles de demostración:</strong> los marcados como ficticios no son personas reales y no reciben citas. Antes de publicar el servicio, sustituye los perfiles de prueba por profesionales reales y verifica sus credenciales.
      </div>

      {aviso && (
        <div className={`p-4 rounded-xl mb-6 text-sm ${aviso.tipo === 'ok' ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
          {aviso.texto}{' '}
          {aviso.tipo === 'ok' && <Link to="/panel" className="underline font-semibold">Ver mis citas</Link>}
        </div>
      )}

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {psicologos.map((p) => (
          <article key={p.id} className={`bg-white p-6 rounded-2xl border shadow-sm ${elegido?.id === p.id ? 'border-sky-400 ring-2 ring-sky-100' : 'border-slate-200'}`}>
            <div className="w-12 h-12 rounded-full bg-mente-lavanda text-purple-800 flex items-center justify-center text-lg font-bold mb-3">
              {(p.usuario?.nombre || 'P').split(' ').slice(0, 2).map((x) => x[0]).join('')}
            </div>
            <h2 className="text-xl font-bold">{p.usuario?.nombre || 'Profesional'}</h2>
            <p className="text-sm text-emerald-700 font-semibold mt-1">{p.especialidad}</p>
            {p.demo
              ? <span className="inline-block mt-2 text-xs bg-amber-100 text-amber-900 px-2 py-1 rounded-full">Perfil ficticio · demostración</span>
              : <span className="inline-block mt-2 text-xs bg-emerald-100 text-emerald-900 px-2 py-1 rounded-full">Perfil aprobado</span>}
            {!p.demo && <p className="text-xs text-slate-500 mt-2">Cédula: {p.cedula_profesional}</p>}
            <p className="text-sm text-slate-600 mt-3">{p.biografia}</p>
            {!p.demo && puedeAgendar && (
              <button
                onClick={() => abrirAgenda(p)}
                className="mt-4 bg-sky-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                Ver horarios y agendar
              </button>
            )}
          </article>
        ))}
      </div>

      {elegido && (
        <form ref={formRef} onSubmit={agendar} className="mt-8 scroll-mt-24 bg-white p-6 rounded-2xl border border-sky-200 max-w-2xl space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-bold text-lg">Agendar con {elegido.usuario?.nombre}</h3>
              <p className="text-sm text-slate-500">Solo se muestran horarios realmente libres.</p>
            </div>
            <button type="button" onClick={() => setElegido(null)} className="text-sm text-slate-500 hover:text-slate-800">Cerrar</button>
          </div>

          <SelectorHorario key={`${elegido.id}-${refresco}`} psicologoId={elegido.id} valor={hueco} onChange={setHueco} />

          {hueco && (
            <p className="text-sm bg-emerald-50 text-emerald-900 rounded-lg p-3">
              Elegiste: <strong className="capitalize">{formatoFecha(hueco.fecha)}</strong> a las <strong>{hueco.hora_inicio.slice(0, 5)}</strong>.
            </p>
          )}

          <div>
            <label className="block text-sm font-medium" htmlFor="motivo">Motivo breve de consulta (opcional)</label>
            <input id="motivo" type="text" maxLength="255" className="w-full border rounded-lg px-3 py-2" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </div>

          <button type="submit" disabled={enviando || !hueco} className="bg-emerald-600 text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50">
            {enviando ? 'Enviando…' : 'Confirmar solicitud'}
          </button>
        </form>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import SelectorHorario from '../components/SelectorHorario';
import DisponibilidadEditor from '../components/DisponibilidadEditor';
import EliminarCuenta from '../components/EliminarCuenta';

const ESTILO_ESTADO = {
  solicitada: 'bg-amber-100 text-amber-900',
  confirmada: 'bg-emerald-100 text-emerald-900',
  completada: 'bg-sky-100 text-sky-900',
  cancelada: 'bg-slate-200 text-slate-700'
};
const TEXTO_ESTADO = {
  solicitada: 'Por confirmar',
  confirmada: 'Confirmada',
  completada: 'Completada',
  cancelada: 'Cancelada'
};

const formatoFecha = (fecha) =>
  new Date(`${fecha}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const hhmm = (hora) => String(hora || '').slice(0, 5);

export default function DashboardPage() {
  const { usuario } = useAuth();
  const [citas, setCitas] = useState([]);
  const [animoHistorial, setAnimoHistorial] = useState([]);
  const [nuevoAnimo, setNuevoAnimo] = useState({ nivel: 4, etiqueta: 'Tranquilo', nota: '' });
  const [stats, setStats] = useState(null);
  const [pendientes, setPendientes] = useState([]);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [reprogramandoId, setReprogramandoId] = useState(null);
  const [nuevoHueco, setNuevoHueco] = useState(null);
  const [refrescoHorarios, setRefrescoHorarios] = useState(0);

  const cargarDatos = () => {
    const ignorar = (err) => console.warn('No se pudo cargar el panel:', err.message);
    api.get('/citas/mias').then(({ data }) => setCitas(Array.isArray(data) ? data : [])).catch(ignorar);
    if (usuario?.rol === 'usuario') {
      api.get('/estado-animo').then(({ data }) => setAnimoHistorial(Array.isArray(data) ? data : [])).catch(ignorar);
    }
    if (usuario?.rol === 'administrador') {
      api.get('/admin/estadisticas').then(({ data }) => setStats(data)).catch(ignorar);
      api.get('/admin/psicologos/pendientes').then(({ data }) => setPendientes(Array.isArray(data) ? data : [])).catch(ignorar);
    }
  };

  useEffect(() => {
    if (usuario) cargarDatos();
  }, [usuario]);

  const registrarAnimo = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/estado-animo', nuevoAnimo);
      setNuevoAnimo({ nivel: 4, etiqueta: 'Tranquilo', nota: '' });
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el registro');
    }
  };

  const cambiarEstadoCita = async (id, estado) => {
    if (estado === 'cancelada' && !window.confirm('¿Seguro que quieres cancelar esta cita?')) return;
    setError('');
    setAviso('');
    try {
      await api.patch(`/citas/${id}/estado`, { estado });
      setAviso(`Cita ${TEXTO_ESTADO[estado].toLowerCase()}.`);
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo actualizar la cita');
    }
  };

  const abrirReprogramar = (id) => {
    setReprogramandoId(id === reprogramandoId ? null : id);
    setNuevoHueco(null);
    setError('');
    setAviso('');
  };

  const guardarReprogramacion = async (id) => {
    if (!nuevoHueco) return;
    setError('');
    try {
      await api.patch(`/citas/${id}/reprogramar`, nuevoHueco);
      setAviso('Cita reprogramada. Queda "por confirmar" hasta que el psicólogo la acepte de nuevo.');
      setReprogramandoId(null);
      setNuevoHueco(null);
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo reprogramar la cita');
      setNuevoHueco(null);
      setRefrescoHorarios((n) => n + 1);
    }
  };

  const validarPsicologo = async (id, estado_validacion) => {
    setError('');
    try {
      await api.patch(`/admin/psicologos/${id}/validar`, { estado_validacion });
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo actualizar el psicólogo');
    }
  };

  if (!usuario) return <div className="p-10 text-center">Inicia sesión para ver tu panel.</div>;

  const activas = citas.filter((c) => ['solicitada', 'confirmada'].includes(c.estado));
  const historial = citas.filter((c) => ['completada', 'cancelada'].includes(c.estado)).reverse();
  const esPsicologo = usuario.rol === 'psicologo';
  const esPaciente = usuario.rol === 'usuario';

  const tarjetaCita = (c, conAcciones) => (
    <div key={c.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">
            {esPsicologo ? `Paciente: ${c.paciente?.nombre || '—'}` : `Psicólogo: ${c.psicologo?.usuario?.nombre || '—'}`}
          </p>
          <p className="text-sm text-slate-700 capitalize">{formatoFecha(c.fecha)}</p>
          <p className="text-sm text-slate-600">{hhmm(c.hora_inicio)} – {hhmm(c.hora_fin)}</p>
          {c.motivo && <p className="text-xs text-slate-500 mt-1">Motivo: {c.motivo}</p>}
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${ESTILO_ESTADO[c.estado]}`}>{TEXTO_ESTADO[c.estado]}</span>
      </div>

      {conAcciones && (
        <div className="flex flex-wrap gap-2">
          {esPsicologo && c.estado === 'solicitada' && (
            <button onClick={() => cambiarEstadoCita(c.id, 'confirmada')} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-sm">Confirmar</button>
          )}
          {esPsicologo && c.estado === 'confirmada' && (
            <button onClick={() => cambiarEstadoCita(c.id, 'completada')} className="bg-sky-600 text-white px-3 py-1.5 rounded-lg text-sm">Marcar como completada</button>
          )}
          {c.estado === 'confirmada' && (
            <Link to={`/sala/${c.sala_uuid}`} className="bg-sky-600 text-white px-3 py-1.5 rounded-lg text-sm">Entrar a sala</Link>
          )}
          {esPaciente && (
            <button onClick={() => abrirReprogramar(c.id)} className="border border-slate-300 px-3 py-1.5 rounded-lg text-sm">
              {reprogramandoId === c.id ? 'Cerrar' : 'Reprogramar'}
            </button>
          )}
          <button onClick={() => cambiarEstadoCita(c.id, 'cancelada')} className="border border-rose-300 text-rose-600 px-3 py-1.5 rounded-lg text-sm">Cancelar</button>
        </div>
      )}

      {conAcciones && esPaciente && reprogramandoId === c.id && c.psicologo?.id && (
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <p className="text-sm font-semibold">Elige un nuevo horario</p>
          <SelectorHorario key={`${c.id}-${refrescoHorarios}`} psicologoId={c.psicologo.id} valor={nuevoHueco} onChange={setNuevoHueco} />
          <button
            onClick={() => guardarReprogramacion(c.id)}
            disabled={!nuevoHueco}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
          >
            Guardar nuevo horario
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Hola, {usuario.nombre}</h1>
        <p className="text-sm text-slate-500 capitalize">Rol: {usuario.rol}</p>
      </div>
      {error && <div className="bg-rose-50 text-rose-700 text-sm p-3 rounded-lg">{error}</div>}
      {aviso && <div className="bg-emerald-50 text-emerald-800 text-sm p-3 rounded-lg">{aviso}</div>}

      {/* PANEL DE ADMINISTRADOR */}
      {usuario.rol === 'administrador' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border"><p className="text-xs text-slate-500">Usuarios</p><p className="text-2xl font-bold">{stats.usuarios}</p></div>
            <div className="bg-white p-4 rounded-xl border"><p className="text-xs text-slate-500">Psicólogos Activos</p><p className="text-2xl font-bold">{stats.psicologos}</p></div>
            <div className="bg-white p-4 rounded-xl border"><p className="text-xs text-slate-500">Citas Totales</p><p className="text-2xl font-bold">{stats.citas}</p></div>
            <div className="bg-white p-4 rounded-xl border"><p className="text-xs text-slate-500">Tests Realizados</p><p className="text-2xl font-bold">{stats.tests}</p></div>
          </div>

          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-4">Psicólogos pendientes de validación</h2>
            {pendientes.length === 0 ? <p className="text-sm text-slate-500">No hay solicitudes pendientes.</p> : (
              <div className="space-y-3">
                {pendientes.map((p) => (
                  <div key={p.id} className="flex items-center justify-between border-b pb-3">
                    <div>
                      <p className="font-semibold">{p.usuario?.nombre} ({p.especialidad})</p>
                      <p className="text-xs text-slate-500">Cédula: {p.cedula_profesional}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => validarPsicologo(p.id, 'aprobado')} className="bg-emerald-600 text-white px-3 py-1 rounded text-sm">Aprobar</button>
                      <button onClick={() => validarPsicologo(p.id, 'rechazado')} className="bg-rose-600 text-white px-3 py-1 rounded text-sm">Rechazar</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SEGUIMIENTO DE ÁNIMO PARA USUARIO */}
      {esPaciente && (
        <div className="grid md:grid-cols-2 gap-6">
          <form onSubmit={registrarAnimo} className="bg-white p-6 rounded-2xl border space-y-4">
            <h2 className="font-bold text-lg">¿Cómo te sientes hoy?</h2>
            <div>
              <label className="block text-sm font-medium">Nivel (1 = Muy bajo, 5 = Excelente)</label>
              <input
                type="range" min="1" max="5"
                value={nuevoAnimo.nivel}
                onChange={(e) => setNuevoAnimo({ ...nuevoAnimo, nivel: Number(e.target.value) })}
                className="w-full"
              />
              <span className="text-sm font-semibold text-emerald-700">Nivel: {nuevoAnimo.nivel} / 5</span>
            </div>
            <div>
              <label className="block text-sm font-medium">Emoción principal</label>
              <input
                type="text"
                required
                maxLength={50}
                className="w-full border rounded-lg px-3 py-2"
                value={nuevoAnimo.etiqueta}
                onChange={(e) => setNuevoAnimo({ ...nuevoAnimo, etiqueta: e.target.value })}
              />
            </div>
            <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
              Guardar registro diario
            </button>
          </form>

          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-4">Evolución de bienestar</h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={animoHistorial}>
                  <XAxis dataKey="fecha" />
                  <YAxis domain={[1, 5]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="nivel" stroke="#0284c7" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* DISPONIBILIDAD DEL PSICÓLOGO */}
      {esPsicologo && <DisponibilidadEditor />}

      {/* CITAS (USUARIO Y PSICÓLOGO) */}
      {usuario.rol !== 'administrador' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-bold text-lg">Próximas citas</h2>
              {esPaciente && <Link to="/psicologos" className="bg-sky-600 text-white px-4 py-2 rounded-lg text-sm font-medium">Agendar nueva cita</Link>}
            </div>
            {activas.length === 0 ? (
              <p className="text-sm text-slate-500">
                No tienes citas pendientes.{esPaciente && ' Agenda una desde el directorio de psicólogos.'}
              </p>
            ) : (
              <div className="space-y-3">{activas.map((c) => tarjetaCita(c, true))}</div>
            )}
          </div>

          {historial.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border">
              <h2 className="font-bold text-lg mb-4">Historial</h2>
              <div className="space-y-3">{historial.map((c) => tarjetaCita(c, false))}</div>
            </div>
          )}
        </div>
      )}

      {/* ZONA DE PELIGRO (el administrador no puede eliminarse desde la app) */}
      {usuario.rol !== 'administrador' && <EliminarCuenta />}
    </div>
  );
}

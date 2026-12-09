import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

// Zona de peligro: eliminar la cuenta propia, pidiendo la contraseña como confirmación.
export default function EliminarCuenta() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const [password, setPassword] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const cerrar = () => {
    setAbierto(false);
    setPassword('');
    setError('');
  };

  const eliminar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await api.delete('/usuarios/me', { data: { password, confirmacion: password } });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar la cuenta');
      setEnviando(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-rose-200">
      <h2 className="font-bold text-lg text-rose-800">Eliminar mi cuenta</h2>
      <p className="text-sm text-slate-600 mt-1">
        Se borrarán de forma permanente tu perfil, tus citas, tus mensajes, tus resultados de autoevaluaciones y tu historial de estado de ánimo. Esta acción no se puede deshacer.
      </p>

      {!abierto ? (
        <button onClick={() => setAbierto(true)} className="mt-4 border border-rose-300 text-rose-700 px-4 py-2 rounded-lg text-sm font-medium">
          Eliminar mi cuenta…
        </button>
      ) : (
        <form onSubmit={eliminar} className="mt-4 space-y-3 max-w-sm">
          <div>
            <label className="block text-sm font-medium" htmlFor="pass-eliminar">Escribe tu contraseña para confirmar</label>
            <input
              id="pass-eliminar"
              type="password"
              required
              autoComplete="current-password"
              className="w-full border rounded-lg px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <div className="bg-rose-50 text-rose-700 text-sm p-3 rounded-lg">{error}</div>}
          <div className="flex gap-3">
            <button type="submit" disabled={enviando || !password} className="bg-rose-600 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
              {enviando ? 'Eliminando…' : 'Eliminar definitivamente'}
            </button>
            <button type="button" onClick={cerrar} className="border border-slate-300 px-4 py-2 rounded-lg text-sm">Cancelar</button>
          </div>
        </form>
      )}
    </div>
  );
}

import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Política de contraseña (debe coincidir con backend/src/utils/validators.js)
const reglasPassword = (password) => [
  { ok: password.length > 8, texto: 'Más de 8 caracteres (mínimo 9)' },
  { ok: /\p{Lu}/u.test(password), texto: 'Al menos una letra mayúscula' },
  { ok: /\d/.test(password), texto: 'Al menos un número' }
];

export default function LoginPage() {
  const { login, registrar, usuario } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.from?.pathname || '/';
  const [modoRegistro, setModoRegistro] = useState(false);
  const [form, setForm] = useState({
    nombre: '', email: '', password: '', rol: 'usuario', cedula_profesional: '', especialidad: ''
  });
  const [error, setError] = useState('');

  // Si ya hay sesion, no tiene sentido mostrar el formulario
  if (usuario) return <Navigate to={destino} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modoRegistro) {
        if (!reglasPassword(form.password).every((r) => r.ok)) {
          setError('La contraseña no cumple los requisitos indicados debajo del campo.');
          return;
        }
        await registrar(form);
      } else {
        await login(form.email, form.password);
      }
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Error de autenticación');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">
          {modoRegistro ? 'Crear cuenta en MenteClara' : 'Iniciar sesión'}
        </h2>
        <p className="text-sm text-slate-500 mb-6">
          Accede a tu espacio personal de seguimiento y citas.
        </p>

        {error && <div className="bg-rose-50 text-rose-700 text-sm p-3 rounded-lg mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {modoRegistro && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  className="w-full border rounded-lg px-3 py-2"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tipo de cuenta</label>
                <select
                  className="w-full border rounded-lg px-3 py-2"
                  value={form.rol}
                  onChange={(e) => setForm({ ...form, rol: e.target.value })}
                >
                  <option value="usuario">Usuario / Estudiante</option>
                  <option value="psicologo">Psicólogo / Profesional</option>
                </select>
              </div>
              {form.rol === 'psicologo' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Cédula Profesional</label>
                    <input
                      type="text"
                      required
                      className="w-full border rounded-lg px-3 py-2"
                      value={form.cedula_profesional}
                      onChange={(e) => setForm({ ...form, cedula_profesional: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Especialidad</label>
                    <input
                      type="text"
                      required
                      className="w-full border rounded-lg px-3 py-2"
                      value={form.especialidad}
                      onChange={(e) => setForm({ ...form, especialidad: e.target.value })}
                    />
                  </div>
                </>
              )}
            </>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Correo electrónico</label>
            <input
              type="email"
              required
              className="w-full border rounded-lg px-3 py-2"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Contraseña</label>
            <input
              type="password"
              required
              className="w-full border rounded-lg px-3 py-2"
              value={form.password}
              autoComplete={modoRegistro ? 'new-password' : 'current-password'}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            {modoRegistro && (
              <ul className="mt-2 space-y-1 text-xs" aria-label="Requisitos de la contraseña">
                {reglasPassword(form.password).map((r) => (
                  <li key={r.texto} className={r.ok ? 'text-emerald-700' : 'text-slate-500'}>
                    {r.ok ? '✔' : '○'} {r.texto}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button type="submit" className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-700">
            {modoRegistro ? 'Registrarme' : 'Entrar'}
          </button>
        </form>

        <button
          onClick={() => setModoRegistro(!modoRegistro)}
          className="mt-4 w-full text-center text-sm text-sky-600 hover:underline"
        >
          {modoRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate aquí'}
        </button>
      </div>
    </div>
  );
}

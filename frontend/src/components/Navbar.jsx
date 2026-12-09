import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PhoneCall } from 'lucide-react';

export default function Navbar() {
  const { usuario, logout } = useAuth();

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 font-bold text-xl text-sky-700">
          <img src="/menteclara-logo.png" alt="Logotipo de MenteClara" className="h-12 w-12 rounded-full object-contain" />
          <span className="leading-tight">Mente<span className="text-emerald-600">Clara</span><small className="block text-[10px] font-medium tracking-[.16em] text-slate-500">BIENESTAR EMOCIONAL</small></span>
        </Link>

        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-600">
          {usuario && (
            <>
              <Link to="/informacion" className="hover:text-sky-600">Informaci&oacute;n</Link>
              <Link to="/ejercicios" className="hover:text-sky-600">Ejercicios</Link>
              <Link to="/tests" className="hover:text-sky-600">Autoevaluaci&oacute;n</Link>
              <Link to="/psicologos" className="hover:text-sky-600">Psic&oacute;logos</Link>
            </>
          )}
          <Link to="/ayuda" className="inline-flex items-center gap-1 text-rose-600 font-semibold hover:text-rose-700">
            <PhoneCall className="w-4 h-4" /> Ayuda ahora
          </Link>

          {usuario ? (
            <>
              <Link to="/panel" className="bg-sky-50 text-sky-700 px-3 py-1.5 rounded-lg hover:bg-sky-100">
                Mi Panel ({usuario.rol})
              </Link>
              <button onClick={logout} className="text-slate-500 hover:text-slate-800">
                Salir
              </button>
            </>
          ) : (
            <Link to="/login" className="bg-emerald-600 text-white px-4 py-1.5 rounded-lg hover:bg-emerald-700">
              Iniciar sesi&oacute;n
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
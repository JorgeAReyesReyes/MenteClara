import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Si no hay sesion, manda a /login y recuerda a donde queria ir la persona.
export default function ProtectedRoute() {
  const { usuario, cargando } = useAuth();
  const location = useLocation();

  if (cargando) return <div className="p-10 text-center text-slate-500">Cargando...</div>;
  if (!usuario) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
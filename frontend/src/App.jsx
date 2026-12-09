import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import InformacionPage from './pages/InformacionPage';
import EjerciciosPage from './pages/EjerciciosPage';
import TestsPage from './pages/TestsPage';
import PsicologosPage from './pages/PsicologosPage';
import AyudaCrisisPage from './pages/AyudaCrisisPage';
import DashboardPage from './pages/DashboardPage';
import SalaVideollamadaPage from './pages/SalaVideollamadaPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Rutas publicas: acceso/registro y lineas de ayuda en crisis */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/ayuda" element={<AyudaCrisisPage />} />

              {/* Todo lo demas exige sesion iniciada */}
              <Route element={<ProtectedRoute />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/informacion" element={<InformacionPage />} />
                <Route path="/ejercicios" element={<EjerciciosPage />} />
                <Route path="/tests" element={<TestsPage />} />
                <Route path="/psicologos" element={<PsicologosPage />} />
                <Route path="/panel" element={<DashboardPage />} />
                <Route path="/sala/:salaUuid" element={<SalaVideollamadaPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
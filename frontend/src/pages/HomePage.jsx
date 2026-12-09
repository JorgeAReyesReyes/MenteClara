import { Link } from 'react-router-dom';
import { Wind, Brain, Calendar, ShieldAlert } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <section className="text-center max-w-2xl mx-auto mb-14 rounded-3xl bg-white border border-slate-200 shadow-sm px-6 py-9">
        <img src="/menteclara-logo.png" alt="Logotipo MenteClara" className="w-36 h-36 object-contain mx-auto mb-4" />
        <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full mb-3">
          Tu espacio seguro de autocuidado emocional
        </span>
        <h1 className="text-4xl font-bold text-slate-900 mb-4">
          Cuida tu bienestar mental paso a paso con <span className="text-sky-600">MenteClara</span>
        </h1>
        <p className="text-slate-600 mb-8">
          Herramientas prácticas de respiración, seguimiento emocional, información confiable y contacto directo con profesionales de la psicología.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/ejercicios" className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-emerald-700">
            Practicar respiración
          </Link>
          <Link to="/psicologos" className="bg-white border border-slate-300 text-slate-700 px-6 py-3 rounded-xl font-medium hover:bg-slate-100">
            Buscar orientación profesional
          </Link>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <Wind className="w-8 h-8 text-emerald-600 mb-3" />
          <h3 className="font-semibold text-lg mb-2">Ejercicios y Sonidos</h3>
          <p className="text-sm text-slate-600">Temporizadores guiados de respiración 4-7-8, cuadrada y sonidos ambientales relajantes.</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <Brain className="w-8 h-8 text-sky-600 mb-3" />
          <h3 className="font-semibold text-lg mb-2">Tests y Estado de Ánimo</h3>
          <p className="text-sm text-slate-600">Autoevaluaciones orientativas y gráfica de evolución emocional diaria.</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <Calendar className="w-8 h-8 text-emerald-600 mb-3" />
          <h3 className="font-semibold text-lg mb-2">Citas y Videollamada</h3>
          <p className="text-sm text-slate-600">Agenda sesiones con psicólogos validados y conéctate mediante chat o videollamada.</p>
        </div>
      </section>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-sm text-amber-900">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <p>
          <strong>Aviso importante:</strong> MenteClara es una plataforma complementaria de bienestar. No emite diagnósticos clínicos ni atiende emergencias. Si atraviesas una crisis, consulta nuestra sección de <Link to="/ayuda" className="underline font-semibold">Líneas de Ayuda</Link>.
        </p>
      </div>
    </div>
  );
}

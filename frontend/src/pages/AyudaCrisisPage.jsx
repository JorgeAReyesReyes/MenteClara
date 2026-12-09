import { useState, useEffect } from 'react';
import api from '../api/axiosClient';
import { PhoneCall } from 'lucide-react';

// NÚMEROS FICTICIOS: proyecto universitario. No se marcan ni corresponden a líneas reales.
// Respaldo local para que la página nunca quede vacía si falla la API.
const lineasRespaldo = [
  { id: 'r1', nombre: 'Línea de Apoyo Emocional (PRUEBA)', telefono: '000 000 0001', horario: '24 horas (ejemplo)', descripcion: 'Dato ficticio para demostración académica.' },
  { id: 'r2', nombre: 'Orientación Psicológica Universitaria (PRUEBA)', telefono: '000 000 0002', horario: 'Lunes a viernes 9:00 a 17:00 (ejemplo)', descripcion: 'Dato ficticio para demostración académica.' }
];

export default function AyudaCrisisPage() {
  const [lineas, setLineas] = useState(lineasRespaldo);

  useEffect(() => {
    api.get('/ayuda/lineas?pais=MX')
      .then(({ data }) => { if (Array.isArray(data) && data.length) setLineas(data); })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="bg-amber-50 border-2 border-amber-300 p-5 rounded-2xl mb-6 text-amber-950">
        <p className="font-bold text-lg">⚠️ Números de prueba — proyecto universitario</p>
        <p className="text-sm mt-2">
          Los teléfonos de esta página son <strong>ficticios</strong> y no pertenecen a ninguna línea de ayuda real. Se muestran solo para demostrar el funcionamiento de la plataforma, por eso no se pueden marcar desde aquí. Por favor no intentes comunicarte con líneas reales para probar esta aplicación.
        </p>
        <p className="text-sm mt-2">
          <strong>Si tú o alguien más está en peligro o en una crisis real</strong>, comunícate de inmediato con los servicios de emergencia de tu localidad (en México, el 911) o busca a una persona de confianza que esté cerca.
        </p>
      </div>

      <div className="bg-rose-50 border border-rose-200 p-6 rounded-2xl mb-8">
        <h1 className="text-2xl font-bold text-rose-900 mb-2">Líneas de apoyo en crisis (ejemplo)</h1>
        <p className="text-sm text-rose-800">
          Así se vería el directorio de líneas de apoyo en una versión real, con teléfonos verificados por la institución.
        </p>
      </div>

      <div className="space-y-4">
        {lineas.map((l) => (
          <div key={l.id} className="bg-white p-6 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-semibold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full mb-2">NÚMERO DE PRUEBA · NO ES REAL</span>
              <h3 className="font-bold text-lg text-slate-900">{l.nombre}</h3>
              <p className="text-sm text-slate-600">{l.descripcion}</p>
              <span className="text-xs text-slate-400">Horario: {l.horario}</span>
            </div>
            {/* Se muestra como texto (no como enlace tel:) para que nadie marque un número por error */}
            <span className="inline-flex items-center gap-2 bg-slate-200 text-slate-700 px-5 py-2.5 rounded-xl font-semibold select-all" title="Número ficticio de prueba">
              <PhoneCall className="w-4 h-4" /> {l.telefono}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

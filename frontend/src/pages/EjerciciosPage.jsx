import { useEffect, useMemo, useState } from 'react';
import api from '../api/axiosClient';
import { useTimer } from '../hooks/useTimer';
import { Play, Pause, RotateCcw, Wind, Brain, Eye, Heart, Volume2 } from 'lucide-react';

const ejerciciosDemo = [
  { id:'resp-1', titulo:'Respiración lenta y cómoda', tipo:'respiracion', descripcion:'Respira suavemente por la nariz y deja salir el aire sin forzarlo. Mantén un ritmo cómodo.', fases_json:[{nombre:'Inhala suavemente',segundos:4},{nombre:'Exhala suavemente',segundos:5}], ciclos_recomendados:8, consejo:'Si contar te incomoda, respira de forma natural. No retengas el aire.' },
  { id:'resp-2', titulo:'Respiración cuadrada', tipo:'respiracion', descripcion:'Una pauta opcional para enfocar la atención. Reduce los tiempos o vuelve a respirar normalmente si lo necesitas.', fases_json:[{nombre:'Inhala',segundos:4},{nombre:'Pausa cómoda',segundos:2},{nombre:'Exhala',segundos:4},{nombre:'Pausa cómoda',segundos:2}], ciclos_recomendados:4, consejo:'Las pausas son opcionales: no fuerces ni contengas el aire si resulta incómodo.' },
  { id:'resp-3', titulo:'Exhalación un poco más larga', tipo:'respiracion', descripcion:'Deja que la salida del aire dure un poco más que la entrada, sin vaciar los pulmones a la fuerza.', fases_json:[{nombre:'Inhala',segundos:3},{nombre:'Exhala lentamente',segundos:5}], ciclos_recomendados:8, consejo:'Si aparece mareo o falta de aire, detente y vuelve a tu respiración habitual.' },
  { id:'mind-1', titulo:'Pausa de atención plena', tipo:'mindfulness', descripcion:'Observa tu respiración, los sonidos y las sensaciones presentes sin intentar cambiarlos.', fases_json:[{nombre:'Observa tu respiración',segundos:20},{nombre:'Escucha los sonidos',segundos:20},{nombre:'Nota tu cuerpo',segundos:20}], ciclos_recomendados:2, consejo:'No hay una forma correcta de hacerlo; cuando te distraigas, vuelve con amabilidad.' },
  { id:'mind-2', titulo:'Anclaje 5-4-3-2-1', tipo:'mindfulness', descripcion:'Reconecta con el entorno identificando elementos que percibes con tus sentidos.', fases_json:[{nombre:'Nombra 5 cosas que ves',segundos:20},{nombre:'Nota 4 cosas que sientes',segundos:20},{nombre:'Identifica 3 sonidos',segundos:20},{nombre:'Reconoce 2 olores',segundos:20},{nombre:'Nota 1 sabor',segundos:20}], ciclos_recomendados:1, consejo:'Adapta los sentidos a tu entorno; puedes omitir cualquiera que no sea cómodo.' },
  { id:'relax-1', titulo:'Relajación de hombros y mandíbula', tipo:'relajacion', descripcion:'Recorre suavemente hombros, mandíbula y manos. Afloja la tensión sin realizar movimientos dolorosos.', fases_json:[{nombre:'Baja los hombros',segundos:15},{nombre:'Relaja la mandíbula',segundos:15},{nombre:'Afloja las manos',segundos:15},{nombre:'Descansa',segundos:15}], ciclos_recomendados:2, consejo:'Haz los movimientos de manera suave y detente si aparece dolor.' },
  { id:'resp-4', titulo:'Respiración diafragmática suave', tipo:'respiracion', descripcion:'Coloca una mano sobre el abdomen y observa cómo se mueve naturalmente al respirar, sin intentar tomar aire de más.', fases_json:[{nombre:'Inhala con suavidad',segundos:4},{nombre:'Suelta el aire',segundos:5}], ciclos_recomendados:8, consejo:'No empujes el abdomen ni fuerces respiraciones profundas.' }
];

export default function EjerciciosPage() {
  const [ejercicios, setEjercicios] = useState(ejerciciosDemo);
  const [seleccionado, setSeleccionado] = useState(ejerciciosDemo[0]);
  const [sonidos, setSonidos] = useState([]);
  const [filtro, setFiltro] = useState('todos');
  useEffect(() => {
    api.get('/ejercicios').then(({data}) => {
      if (Array.isArray(data) && data.length) {
        const lista = [...data, ...ejerciciosDemo.filter(d => !data.some(x => x.titulo === d.titulo))];
        setEjercicios(lista); setSeleccionado(lista[0]);
      }
    }).catch(() => {});
    api.get('/sonidos?q=rain').then(({data}) => setSonidos(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);
  const fases = useMemo(() => seleccionado?.fases_json || [], [seleccionado]);
  const { activo, setActivo, reiniciar, faseActual, segundosRestantes, cicloActual } = useTimer(fases, seleccionado?.ciclos_recomendados || 4);
  const visibles = ejercicios.filter(e => filtro === 'todos' || e.tipo === filtro);
  return <div className="max-w-6xl mx-auto px-4 py-10">
    <div className="mb-8"><p className="text-emerald-700 font-semibold text-sm">HERRAMIENTAS DE AUTOCUIDADO</p><h1 className="text-3xl font-bold mt-1">Ejercicios guiados</h1><p className="text-slate-600 mt-2 max-w-2xl">Prácticas breves para hacer una pausa, enfocar la atención y explorar formas de relajación.</p></div>
    <div className="flex flex-wrap gap-2 mb-6">{[['todos','Todos'],['respiracion','Respiración'],['mindfulness','Atención plena'],['relajacion','Relajación']].map(([v,l])=><button key={v} onClick={()=>setFiltro(v)} className={`px-4 py-2 rounded-full border text-sm font-medium ${filtro===v?'bg-emerald-600 text-white border-emerald-600':'bg-white border-slate-200'}`}>{l}</button>)}</div>
    <div className="grid lg:grid-cols-[.9fr_1.1fr] gap-6">
      <div className="space-y-3">{visibles.map(e=><button key={e.id} onClick={()=>{setSeleccionado(e);}} className={`w-full text-left p-4 rounded-2xl border bg-white ${seleccionado?.id===e.id?'border-emerald-500 ring-2 ring-emerald-100':'border-slate-200'}`}><div className="flex gap-3 items-start"><span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">{e.tipo==='respiracion'?<Wind/>:e.tipo==='mindfulness'?<Eye/>:<Heart/>}</span><span><strong className="block text-slate-900">{e.titulo}</strong><span className="block text-sm text-slate-600 mt-1">{e.descripcion}</span></span></div></button>)}</div>
      {seleccionado && <section className="bg-white p-7 md:p-9 rounded-3xl border border-slate-200 text-center flex flex-col items-center justify-center shadow-sm"><span className="text-xs uppercase tracking-wider text-emerald-700 font-bold">Ciclo {cicloActual} de {seleccionado.ciclos_recomendados}</span><h2 className="text-2xl font-bold mt-2 mb-6">{seleccionado.titulo}</h2><div className="w-48 h-48 rounded-full bg-sky-50 border-[7px] border-emerald-500 flex flex-col items-center justify-center mb-6"><span className="text-5xl font-bold text-slate-900">{segundosRestantes}</span><span className="text-sm font-semibold text-emerald-700 mt-1">{faseActual.nombre}</span></div><div className="flex gap-3"><button onClick={()=>setActivo(!activo)} className="inline-flex items-center gap-2 bg-emerald-600 text-white px-5 py-3 rounded-xl font-semibold">{activo?<><Pause size={18}/> Pausar</>:<><Play size={18}/> Iniciar</>}</button><button onClick={reiniciar} className="inline-flex items-center gap-2 border border-slate-300 px-4 py-3 rounded-xl"><RotateCcw size={18}/> Reiniciar</button></div><p className="text-sm text-slate-600 mt-5 max-w-md">{seleccionado.consejo || 'Realiza el ejercicio a tu propio ritmo y detente si te resulta incómodo.'}</p></section>}
    </div>
    <div className="mt-10 p-5 rounded-2xl bg-mente-lavanda border border-purple-200"><strong className="text-purple-900">Una nota de cuidado</strong><p className="text-sm text-slate-700 mt-1">Estos ejercicios son recursos generales de bienestar, no tratamientos. No fuerces la respiración ni mantengas el aire si te causa incomodidad. Detente y respira normalmente si sientes mareo, dolor o falta de aire.</p></div>
    {sonidos.length>0 && <section className="mt-10"><h2 className="font-bold text-xl mb-4 flex items-center gap-2"><Volume2 className="text-sky-600"/> Sonidos ambientales</h2><div className="grid md:grid-cols-3 gap-4">{sonidos.map(s=><div key={s.id} className="bg-white p-4 rounded-xl border border-slate-200"><p className="font-medium text-sm mb-2">{s.nombre}</p><audio controls loop src={s.previewUrl} className="w-full h-8"/></div>)}</div></section>}
  </div>;
}

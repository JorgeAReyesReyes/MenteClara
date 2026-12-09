import { useState, useEffect, useCallback } from 'react';

const SIN_FASES = [];

// Función pura: calcula el siguiente segundo. Antes se llamaban otros setState dentro del
// updater de setSegundosRestantes, lo que en React StrictMode (doble invocación) saltaba ciclos.
function avanzar(prev, fases, ciclosTotales) {
  if (prev.terminado) return prev;
  if (prev.segundos > 1) return { ...prev, segundos: prev.segundos - 1 };
  const siguiente = prev.fase + 1;
  if (siguiente < fases.length) return { ...prev, fase: siguiente, segundos: fases[siguiente].segundos };
  if (prev.ciclo < ciclosTotales) return { fase: 0, segundos: fases[0].segundos, ciclo: prev.ciclo + 1, terminado: false };
  return { ...prev, segundos: 0, terminado: true };
}

const estadoInicial = (fases) => ({ fase: 0, segundos: fases[0]?.segundos || 4, ciclo: 1, terminado: false });

export function useTimer(fases = SIN_FASES, ciclosTotales = 4) {
  const [activo, setActivoInterno] = useState(false);
  const [estado, setEstado] = useState(() => estadoInicial(fases));

  // Al cambiar de ejercicio se reinicia todo
  useEffect(() => {
    setEstado(estadoInicial(fases));
    setActivoInterno(false);
  }, [fases, ciclosTotales]);

  useEffect(() => {
    if (!activo || fases.length === 0) return undefined;
    const timer = setInterval(() => setEstado((prev) => avanzar(prev, fases, ciclosTotales)), 1000);
    return () => clearInterval(timer);
  }, [activo, fases, ciclosTotales]);

  useEffect(() => {
    if (estado.terminado) setActivoInterno(false);
  }, [estado.terminado]);

  // Si el ejercicio ya terminó, "Iniciar" empieza de nuevo (antes se quedaba en 0).
  const setActivo = useCallback((valor) => {
    if (valor && estado.terminado) setEstado(estadoInicial(fases));
    setActivoInterno(Boolean(valor));
  }, [estado.terminado, fases]);

  const reiniciar = useCallback(() => {
    setActivoInterno(false);
    setEstado(estadoInicial(fases));
  }, [fases]);

  return {
    activo,
    setActivo,
    reiniciar,
    faseActual: estado.terminado ? { nombre: '¡Listo!', segundos: 0 } : (fases[estado.fase] || { nombre: 'Listo', segundos: 0 }),
    segundosRestantes: estado.segundos,
    cicloActual: estado.ciclo
  };
}

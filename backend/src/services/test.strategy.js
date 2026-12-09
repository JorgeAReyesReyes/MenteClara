// Patrón Strategy para cálculo informativo de tests de autoevaluación.
// Los umbrales y textos coinciden con los de frontend/src/pages/TestsPage.jsx (5 preguntas, 0-4 puntos,
// máximo 20) para que lo que ve la persona sea igual a lo que se guarda en la base de datos.
const sumar = (respuestas) => respuestas.reduce((acc, v) => acc + Number(v || 0), 0);

// Escalas "a mayor puntaje, más señales" (estrés, ansiedad): <7 Bajo, <14 Moderado, resto Elevado.
function clasificarSenales(puntaje) {
  if (puntaje < 7) {
    return {
      puntaje,
      nivel: 'Bajo',
      recomendacion: 'Tus respuestas reflejan pocas señales en este cuestionario. Continúa observando cómo te sientes.'
    };
  }
  if (puntaje < 14) {
    return {
      puntaje,
      nivel: 'Moderado',
      recomendacion: 'Tus respuestas muestran algunas señales que merecen atención. Prueba pausas, respiración cómoda y apoyo social.'
    };
  }
  return {
    puntaje,
    nivel: 'Elevado',
    recomendacion: 'Tus respuestas muestran señales frecuentes. Considera hablar con un profesional de salud para recibir orientación.'
  };
}

const estrategiasTest = {
  estres: (respuestas) => clasificarSenales(sumar(respuestas)),
  ansiedad: (respuestas) => clasificarSenales(sumar(respuestas)),
  // Escala invertida: a mayor puntaje, más hábitos favorables.
  bienestar: (respuestas) => {
    const puntaje = sumar(respuestas);
    if (puntaje >= 14) {
      return { puntaje, nivel: 'Hábitos favorables', recomendacion: 'Identificas varios hábitos que pueden apoyar tu bienestar. Procura mantenerlos de manera flexible.' };
    }
    if (puntaje >= 8) {
      return { puntaje, nivel: 'Hábitos variables', recomendacion: 'Algunos hábitos están presentes y otros podrían necesitar atención. Elige un cambio pequeño y realista.' };
    }
    return { puntaje, nivel: 'Conviene reforzar el autocuidado', recomendacion: 'Puede ser útil revisar tus necesidades de descanso, apoyo y pausas. Considera conversar con alguien de confianza o un profesional.' };
  }
};

function evaluarTest(tipo, respuestas) {
  if (!Object.prototype.hasOwnProperty.call(estrategiasTest, tipo)) {
    throw new Error('Tipo de test no válido');
  }
  if (!Array.isArray(respuestas) || respuestas.length === 0 ||
      respuestas.some((valor) => valor === null || valor === '' || !Number.isFinite(Number(valor)) || Number(valor) < 0 || Number(valor) > 4)) {
    throw new Error('Las respuestas deben ser un arreglo de valores entre 0 y 4');
  }
  const resultado = estrategiasTest[tipo](respuestas);
  return {
    ...resultado,
    aviso_legal: 'Este resultado tiene carácter exclusivamente informativo y orientativo; no constituye un diagnóstico clínico ni sustituye la valoración profesional.'
  };
}

module.exports = { evaluarTest };

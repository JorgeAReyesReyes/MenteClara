const axios = require('axios');

const cacheSonidos = new Map();

const sonidosRespaldo = [
  { id: 'local-1', nombre: 'Lluvia suave en ventana', duracion: 120, previewUrl: 'https://actions.google.com/sounds/v1/weather/rain_heavy_loud.ogg' },
  { id: 'local-2', nombre: 'Olas del mar tranquilas', duracion: 120, previewUrl: 'https://actions.google.com/sounds/v1/water/waves_crashing_on_rock_beach.ogg' },
  { id: 'local-3', nombre: 'Bosque y viento suave', duracion: 120, previewUrl: 'https://actions.google.com/sounds/v1/ambiences/forest_morning.ogg' }
];

async function buscarSonidos(query = 'rain') {
  if (cacheSonidos.has(query)) {
    return cacheSonidos.get(query);
  }
  if (!process.env.FREESOUND_API_KEY) {
    return sonidosRespaldo;
  }
  try {
    const { data } = await axios.get('https://freesound.org/apiv2/search/text/', {
      params: {
        query,
        filter: 'license:"Creative Commons 0"',
        fields: 'id,name,duration,previews',
        page_size: 8,
        token: process.env.FREESOUND_API_KEY
      }
    });
    const resultados = (data.results || []).map((item) => ({
      id: item.id,
      nombre: item.name,
      duracion: Math.round(item.duration),
      previewUrl: item.previews?.['preview-hq-mp3'] || item.previews?.['preview-lq-mp3']
    }));
    const salida = resultados.length ? resultados : sonidosRespaldo;
    cacheSonidos.set(query, salida);
    return salida;
  } catch (error) {
    console.error('[FreesoundAdapter] Usando respaldo local:', error.message);
    return sonidosRespaldo;
  }
}

module.exports = { buscarSonidos };

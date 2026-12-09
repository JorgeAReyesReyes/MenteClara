const axios = require('axios');
const { LineaAyuda } = require('../models');

async function obtenerLineasCrisis(pais = 'MX') {
  if (process.env.THROUGHLINE_API_KEY) {
    try {
      const { data } = await axios.get('https://api.throughlinecare.com/v1/helplines', {
        params: { country: pais },
        headers: { Authorization: `Bearer ${process.env.THROUGHLINE_API_KEY}` },
        timeout: 4000
      });
      if (Array.isArray(data?.data) && data.data.length > 0) {
        return data.data.map((l) => ({
          id: l.id,
          pais,
          nombre: l.name,
          telefono: l.phone_number,
          horario: l.hours || '24/7',
          descripcion: l.description
        }));
      }
    } catch (error) {
      console.warn('[ThroughLineAdapter] Fallback a tabla local:', error.message);
    }
  }
  return await LineaAyuda.findAll({ where: { pais } });
}

module.exports = { obtenerLineasCrisis };

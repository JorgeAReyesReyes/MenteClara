const axios = require('axios');

async function obtenerCredencialesICE() {
  const defaultStun = [{ urls: 'stun:stun.l.google.com:19302' }];
  if (!process.env.METERED_API_KEY || !process.env.METERED_APP_NAME) {
    return defaultStun;
  }
  try {
    const url = `https://${process.env.METERED_APP_NAME}.metered.live/api/v1/turn/credentials?apiKey=${process.env.METERED_API_KEY}`;
    const { data } = await axios.get(url);
    return data;
  } catch (error) {
    console.error('[MeteredAdapter] Fallback a STUN público:', error.message);
    return defaultStun;
  }
}

module.exports = { obtenerCredencialesICE };

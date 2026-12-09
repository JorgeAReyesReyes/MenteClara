const axios = require('axios');

async function verificarIdTokenGoogle(idToken) {
  const { data } = await axios.get('https://oauth2.googleapis.com/tokeninfo', { params: { id_token: idToken }, timeout: 5000 });
  // Sin GOOGLE_CLIENT_ID no se puede comprobar que el token sea para esta app: se rechaza.
  if (!process.env.GOOGLE_CLIENT_ID || data.aud !== process.env.GOOGLE_CLIENT_ID) {
    throw new Error('Token de Google no corresponde a esta aplicación');
  }
  if (String(data.email_verified) !== 'true') {
    throw new Error('El correo de Google no está verificado');
  }
  return {
    googleId: data.sub,
    email: data.email,
    nombre: data.name || data.email.split('@')[0],
    avatarUrl: data.picture
  };
}

async function crearEventoCalendar(accessToken, { fecha, horaInicio, horaFin }) {
  if (!accessToken) return null;
  try {
    const startDateTime = `${fecha}T${horaInicio}`;
    const endDateTime = `${fecha}T${horaFin}`;
    const { data } = await axios.post(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        summary: 'Cita MenteClara',
        description: 'Sesión programada a través de la plataforma MenteClara.',
        start: { dateTime: startDateTime, timeZone: 'America/Mexico_City' },
        end: { dateTime: endDateTime, timeZone: 'America/Mexico_City' }
      },
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    return data.id;
  } catch (error) {
    console.error('[GoogleCalendarAdapter] Error creando evento:', error.message);
    return null;
  }
}

module.exports = { verificarIdTokenGoogle, crearEventoCalendar };

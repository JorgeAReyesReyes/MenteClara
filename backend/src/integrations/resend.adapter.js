const axios = require('axios');
const { escaparHtml } = require('../utils/validators');

async function enviarCorreoConfirmacion({ destinatario, nombre, fecha, hora, enlaceSala }) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[ResendAdapter - Simulado] Correo a ${destinatario}: Cita el ${fecha} a las ${hora}`);
    return { simulated: true };
  }
  try {
    const { data } = await axios.post(
      'https://api.resend.com/emails',
      {
        from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
        to: destinatario,
        subject: 'Cita Confirmada — MenteClara',
        html: `
          <h2>Hola ${escaparHtml(nombre)}, tu cita ha sido confirmada</h2>
          <p><strong>Fecha:</strong> ${escaparHtml(fecha)}</p>
          <p><strong>Hora:</strong> ${escaparHtml(hora)}</p>
          <p>Puedes ingresar a la sala virtual desde tu panel en MenteClara: <a href="${escaparHtml(enlaceSala)}">${escaparHtml(enlaceSala)}</a></p>
        `
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 8000
      }
    );
    return data;
  } catch (error) {
    console.error('[ResendAdapter] Error al enviar correo:', error.message);
    return null;
  }
}

module.exports = { enviarCorreoConfirmacion };

// Reglas para eliminar una cuenta (lógica pura, sin base de datos).
// Devuelve null si se puede eliminar, o { status, mensaje } si no.
function validarEliminacionCuenta({ rol, citasActivas = 0 }) {
  if (rol === 'administrador') {
    return { status: 403, mensaje: 'Las cuentas de administrador no se pueden eliminar desde la aplicación' };
  }
  // Borrar a un psicólogo elimina en cascada sus citas; no se permite si hay pacientes esperando.
  if (rol === 'psicologo' && citasActivas > 0) {
    return {
      status: 409,
      mensaje: `Tienes ${citasActivas} cita(s) pendiente(s) o confirmada(s). Cancélalas o complétalas antes de eliminar tu cuenta`
    };
  }
  return null;
}

module.exports = { validarEliminacionCuenta };

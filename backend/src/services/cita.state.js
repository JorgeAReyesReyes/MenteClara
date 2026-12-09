// Patrón State para transiciones válidas de citas
const transicionesPermitidas = {
  solicitada: {
    confirmada: ['psicologo'],
    cancelada: ['usuario', 'psicologo']
  },
  confirmada: {
    completada: ['psicologo'],
    cancelada: ['usuario', 'psicologo']
  },
  completada: {},
  cancelada: {}
};

function validarTransicionCita(estadoActual, nuevoEstado, rolUsuario) {
  const permitidas = transicionesPermitidas[estadoActual] || {};
  const rolesAutorizados = permitidas[nuevoEstado];
  if (!rolesAutorizados) return false;
  return rolesAutorizados.includes(rolUsuario);
}

module.exports = { validarTransicionCita };

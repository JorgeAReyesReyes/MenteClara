const test = require('node:test');
const assert = require('node:assert/strict');
const { validarEliminacionCuenta } = require('../src/services/cuenta');

test('un paciente puede eliminar su cuenta', () => {
  assert.equal(validarEliminacionCuenta({ rol: 'usuario' }), null);
});

test('el administrador no puede eliminarse desde la app', () => {
  assert.equal(validarEliminacionCuenta({ rol: 'administrador' }).status, 403);
});

test('un psicólogo con citas activas no puede eliminarse, sin ellas sí', () => {
  assert.equal(validarEliminacionCuenta({ rol: 'psicologo', citasActivas: 2 }).status, 409);
  assert.equal(validarEliminacionCuenta({ rol: 'psicologo', citasActivas: 0 }), null);
});

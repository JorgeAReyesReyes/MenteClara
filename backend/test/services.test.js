const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluarTest } = require('../src/services/test.strategy');
const { validarTransicionCita } = require('../src/services/cita.state');

test('el test de estrés calcula el puntaje y devuelve aviso informativo', () => {
  const resultado = evaluarTest('estres', [1, 2, 3]);
  assert.equal(resultado.puntaje, 6);
  assert.equal(resultado.nivel, 'Bajo');
  assert.match(resultado.aviso_legal, /no constituye un diagnóstico clínico/);
});

test('el test de ansiedad clasifica puntajes moderados', () => {
  const resultado = evaluarTest('ansiedad', [3, 3, 3]);
  assert.equal(resultado.puntaje, 9);
  assert.equal(resultado.nivel, 'Moderado');
});

test('rechaza tipos de test no reconocidos', () => {
  assert.throws(() => evaluarTest('inventado', []), /Tipo de test no válido/);
});

test('solo un psicólogo puede confirmar una cita solicitada', () => {
  assert.equal(validarTransicionCita('solicitada', 'confirmada', 'psicologo'), true);
  assert.equal(validarTransicionCita('solicitada', 'confirmada', 'usuario'), false);
});

test('una cita completada no puede reabrirse', () => {
  assert.equal(validarTransicionCita('completada', 'confirmada', 'psicologo'), false);
});

test('el test de bienestar acepta respuestas y devuelve orientación', () => {
  const resultado = evaluarTest('bienestar', [3, 3, 4, 3, 4]);
  assert.equal(resultado.puntaje, 17);
  assert.equal(resultado.nivel, 'Hábitos favorables');
});

test('los umbrales del backend coinciden con los del frontend (frontera en 7 y 14)', () => {
  assert.equal(evaluarTest('estres', [2, 2, 1, 1, 0]).nivel, 'Bajo');      // 6
  assert.equal(evaluarTest('estres', [2, 2, 2, 1, 0]).nivel, 'Moderado'); // 7
  assert.equal(evaluarTest('ansiedad', [3, 3, 3, 3, 1]).nivel, 'Moderado'); // 13
  assert.equal(evaluarTest('ansiedad', [3, 3, 3, 3, 2]).nivel, 'Elevado');  // 14
  assert.equal(evaluarTest('bienestar', [2, 2, 2, 1, 0]).nivel, 'Conviene reforzar el autocuidado'); // 7
  assert.equal(evaluarTest('bienestar', [2, 2, 2, 1, 1]).nivel, 'Hábitos variables'); // 8
});

test('rechaza respuestas fuera de rango, vacías o no numéricas', () => {
  assert.throws(() => evaluarTest('estres', [5]), /entre 0 y 4/);
  assert.throws(() => evaluarTest('estres', [null]), /entre 0 y 4/);
  assert.throws(() => evaluarTest('estres', []), /entre 0 y 4/);
  assert.throws(() => evaluarTest('estres', ['x']), /entre 0 y 4/);
});

test('un usuario no puede confirmar y un psicólogo puede cancelar una cita confirmada', () => {
  assert.equal(validarTransicionCita('confirmada', 'completada', 'usuario'), false);
  assert.equal(validarTransicionCita('confirmada', 'cancelada', 'psicologo'), true);
});

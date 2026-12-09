const test = require('node:test');
const assert = require('node:assert/strict');
const {
  esEmailValido, esPasswordSegura, esFechaValida, normalizarHora, horaAMinutos, minutosAHora, escaparHtml
} = require('../src/utils/validators');

test('valida correos reales (antes el regex con doble escape rechazaba todos)', () => {
  assert.equal(esEmailValido('ana.lopez@universidad.edu.mx'), true);
  assert.equal(esEmailValido('sandra@correo.com'), true); // contiene "s"
  assert.equal(esEmailValido('sin-arroba.com'), false);
  assert.equal(esEmailValido('a@b'), false);
  assert.equal(esEmailValido('a b@c.com'), false);
  assert.equal(esEmailValido(null), false);
});

test('valida fechas y horas', () => {
  assert.equal(esFechaValida('2026-12-08'), true);
  assert.equal(esFechaValida('2026-02-30'), false);
  assert.equal(esFechaValida('08/12/2026'), false);
  assert.equal(normalizarHora('9:00'), null);
  assert.equal(normalizarHora('09:00'), '09:00:00');
  assert.equal(normalizarHora('23:59:10'), '23:59:10');
  assert.equal(normalizarHora('24:00'), null);
  assert.equal(minutosAHora(horaAMinutos('10:30:00') + 60), '11:30:00');
});

test('escapa HTML para los correos', () => {
  assert.equal(escaparHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
});

test('la contraseña exige más de 8 caracteres, una mayúscula y un número', () => {
  assert.equal(esPasswordSegura('Prueba1234'), true);
  assert.equal(esPasswordSegura('Abcdefg12'), true);      // 9 caracteres
  assert.equal(esPasswordSegura('Abcdef12'), false);      // 8 caracteres: no es "más de 8"
  assert.equal(esPasswordSegura('prueba12345'), false);   // sin mayúscula
  assert.equal(esPasswordSegura('PruebaPrueba'), false);  // sin número
  assert.equal(esPasswordSegura('PRUEBA12345'), true);
  assert.equal(esPasswordSegura('Ñandú12345'), true);     // mayúscula con acento/ñ
  assert.equal(esPasswordSegura('A1' + 'a'.repeat(71)), false); // más de 72
  assert.equal(esPasswordSegura(undefined), false);
});

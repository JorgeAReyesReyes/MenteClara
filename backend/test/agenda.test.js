const test = require('node:test');
const assert = require('node:assert/strict');
const { generarSlots, hayTraslape, slotDentroDeVentanas } = require('../src/services/agenda');

const ventanas = [{ hora_inicio: '09:00:00', hora_fin: '12:00:00' }];

test('genera huecos de 1 hora dentro de la ventana', () => {
  const slots = generarSlots({ ventanas });
  assert.deepEqual(slots.map((s) => s.hora_inicio), ['09:00:00', '10:00:00', '11:00:00']);
  assert.equal(slots[2].hora_fin, '12:00:00');
});

test('oculta los huecos ocupados por citas activas', () => {
  const slots = generarSlots({ ventanas, ocupadas: [{ hora_inicio: '10:00:00', hora_fin: '11:00:00' }] });
  assert.deepEqual(slots.map((s) => s.hora_inicio), ['09:00:00', '11:00:00']);
});

test('oculta las horas que ya pasaron hoy', () => {
  const slots = generarSlots({ ventanas, despuesDeMin: 10 * 60 }); // son las 10:00
  assert.deepEqual(slots.map((s) => s.hora_inicio), ['11:00:00']);
});

test('no duplica huecos si las ventanas se traslapan y descarta ventanas menores a 1 hora', () => {
  const slots = generarSlots({
    ventanas: [
      { hora_inicio: '09:00:00', hora_fin: '11:00:00' },
      { hora_inicio: '09:00:00', hora_fin: '10:30:00' },
      { hora_inicio: '15:00:00', hora_fin: '15:30:00' }
    ]
  });
  assert.deepEqual(slots.map((s) => s.hora_inicio), ['09:00:00', '10:00:00']);
});

test('detecta traslapes y rangos fuera de la disponibilidad', () => {
  assert.equal(hayTraslape([{ hora_inicio: '10:00:00', hora_fin: '11:00:00' }], 10 * 60 + 30, 11 * 60 + 30), true);
  assert.equal(hayTraslape([{ hora_inicio: '10:00:00', hora_fin: '11:00:00' }], 11 * 60, 12 * 60), false);
  assert.equal(slotDentroDeVentanas(ventanas, 9 * 60, 10 * 60), true);
  assert.equal(slotDentroDeVentanas(ventanas, 11 * 60 + 30, 12 * 60 + 30), false);
});

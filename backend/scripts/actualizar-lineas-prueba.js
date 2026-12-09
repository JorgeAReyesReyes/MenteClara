// Reemplaza las líneas de ayuda de la base por números FICTICIOS de prueba, sin borrar usuarios ni citas.
//   node scripts/actualizar-lineas-prueba.js
require('dotenv').config();
const mysql = require('mysql2/promise');

const lineas = [
  ['MX', 'L\u00ednea de Apoyo Emocional (PRUEBA)', '000 000 0001', '24 horas (ejemplo)'],
  ['MX', 'Orientaci\u00f3n Psicol\u00f3gica Universitaria (PRUEBA)', '000 000 0002', 'Lunes a viernes 9:00 a 17:00 (ejemplo)'],
  ['MX', 'Primeros Auxilios Psicol\u00f3gicos (PRUEBA)', '000 000 0003', 'Lunes a viernes 8:00 a 18:00 (ejemplo)']
];
const descripcion = 'N\u00daMERO DE PRUEBA: dato ficticio para demostraci\u00f3n acad\u00e9mica. No es una l\u00ednea real.';

(async () => {
  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'menteclara_db',
    charset: 'UTF8MB4_UNICODE_CI'
  });
  try {
    await conexion.query('DELETE FROM lineas_ayuda');
    for (const [pais, nombre, telefono, horario] of lineas) {
      await conexion.query(
        'INSERT INTO lineas_ayuda (pais, nombre, telefono, horario, descripcion) VALUES (?, ?, ?, ?, ?)',
        [pais, nombre, telefono, horario, descripcion]
      );
    }
    const [filas] = await conexion.query('SELECT nombre, telefono FROM lineas_ayuda');
    console.log('Lineas de ayuda actualizadas (numeros ficticios):');
    filas.forEach((f) => console.log(' -', f.nombre, f.telefono));
  } catch (err) {
    console.error('Error:', err.message);
    process.exitCode = 1;
  } finally {
    await conexion.end();
  }
})();

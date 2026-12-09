// Carga database/menteclara_schema.sql usando Node + mysql2 (siempre en UTF-8), sin depender
// de la codificación de la consola de Windows ni del cliente `mysql`.
//   npm run db:init     -> crea la base y los datos semilla (no borra si ya existe)
//   npm run db:reset    -> BORRA menteclara_db y la vuelve a crear desde cero
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const reset = process.argv.includes('--reset');
  const nombreDb = process.env.DB_NAME || 'menteclara_db';
  const archivo = path.resolve(__dirname, '../../database/menteclara_schema.sql');

  let sql = fs.readFileSync(archivo, 'utf8').replace(/^﻿/, '');
  if (sql.includes('�') || /Ã[³©¡±­º]|├[│®¡]/.test(sql)) {
    console.error('El archivo SQL no está en UTF-8 (alguien lo guardó con otra codificación). Vuelve a copiarlo del zip original.');
    process.exit(1);
  }

  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    multipleStatements: true,
    charset: 'UTF8MB4_UNICODE_CI'
  });

  try {
    if (reset) {
      await conexion.query(`DROP DATABASE IF EXISTS \`${nombreDb}\``);
      console.log(`Base ${nombreDb} eliminada.`);
    }
    await conexion.query(sql);
    const [filas] = await conexion.query(`SELECT titulo FROM \`${nombreDb}\`.contenidos ORDER BY id LIMIT 1`);
    console.log('Base cargada correctamente. Ejemplo de contenido:', filas[0]?.titulo);
  } catch (err) {
    console.error('Error cargando la base:', err.message);
    process.exitCode = 1;
  } finally {
    await conexion.end();
  }
})();

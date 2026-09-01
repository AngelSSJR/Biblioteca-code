// =============================================
// db.js — CONEXIÓN A LA BASE DE DATOS MySQL
// =============================================
//
// PATRÓN: Pool de Conexiones (importante para la exposición)
//
// ¿Qué es un pool de conexiones?
//   En vez de abrir y cerrar una conexión a MySQL por CADA petición HTTP,
//   se crea un "grupo" (pool) de conexiones que se reutilizan.
//   Si 10 usuarios hacen peticiones simultáneamente, el pool maneja
//   las 10 conexiones sin crear/destruir cada una.
//
// ¿Por qué mysql2/promise?
//   mysql2 soporta Promesas nativamente, lo que permite usar async/await
//   en vez de callbacks (más legible, menos propenso a errores).
//
// ¿De dónde vienen las credenciales?
//   Del archivo .env (nunca se escriben en código fuente)
//   Esto es una BUENA PRÁCTICA de seguridad: si el código se sube a
//   GitHub, las credenciales no quedan expuestas.
//
// VARIABLES DE ENTorno (.env):
//   DB_HOST=localhost
//   DB_PORT=3306
//   DB_USER=biblioteca
//   DB_PASSWORD=Biblioteca2024!
//   DB_NAME=biblioteca_el_ferry
//
// USO EN MODELOS:
//   const pool = require('../config/db');
//   const [rows] = await pool.execute('SELECT * FROM libros');
// =============================================

const mysql = require('mysql2/promise');

// Se crea el pool con las credenciales de .env
const pool = mysql.createPool({
    host: process.env.DB_HOST?.trim(),        // .trim() elimina espacios accidentales
    user: process.env.DB_USER?.trim(),
    password: process.env.DB_PASSWORD?.trim(),
    database: process.env.DB_NAME?.trim(),
    port: parseInt(process.env.DB_PORT) || 3306,
});

// Función que verifica si la conexión funciona
// Se ejecuta UNA sola vez al iniciar el servidor
async function probarConexion() {
    try {
        // getConnection() toma una conexión del pool
        const connection = await pool.getConnection();
        console.log("Conexion exitosa con mysql");

        // IMPORTANTE: sempre hay que liberar la conexión con release()
        // si no, el pool se queda sin conexiones disponibles
        connection.release();

    } catch (error) {
        console.error("Error al connectar con mysql");
        console.error(error.message);
    }
}

probarConexion()

module.exports = pool;

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST?.trim(),
    user: process.env.DB_USER?.trim(),
    password: process.env.DB_PASSWORD?.trim(),
    database: process.env.DB_NAME?.trim(),
    port: parseInt(process.env.DB_PORT) || 3306,
});

async function probarConexion() {
    try {
        const connection = await pool.getConnection();

        console.log("Conexion exitosa con mysql");

        connection.release();

    } catch (error) {
        console.error("Error al connectar con mysql");
        console.error(error.message);

    }
}

probarConexion()

module.exports = pool;

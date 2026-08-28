require("dotenv").config();
const mysql = require("mysql2/promise");

(async () => {
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST?.trim(),
        user: process.env.DB_USER?.trim(),
        password: process.env.DB_PASSWORD?.trim(),
        database: process.env.DB_NAME?.trim(),
        port: parseInt(process.env.DB_PORT) || 3306
    });

    await conn.execute(
        "CREATE TABLE IF NOT EXISTS notificaciones (" +
        "id          INT AUTO_INCREMENT PRIMARY KEY," +
        "tipo        VARCHAR(30)  NOT NULL," +
        "mensaje     TEXT         NOT NULL," +
        "entidad     VARCHAR(50)  NULL," +
        "entidad_id  INT UNSIGNED NULL," +
        "detalle     TEXT         NULL," +
        "usuario_id  INT          NOT NULL," +
        "leido       TINYINT(1)   NOT NULL DEFAULT 0," +
        "created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP," +
        "CONSTRAINT fk_notif_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)" +
        " ON UPDATE CASCADE ON DELETE CASCADE" +
        ") ENGINE=InnoDB"
    );

    console.log("Tabla notificaciones creada correctamente");
    await conn.end();
})();
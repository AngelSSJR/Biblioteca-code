const pool = require("../config/db");

const Notificacion = {
    async crear(tipo, mensaje, usuario_id, entidad, entidad_id, detalle) {
        const [result] = await pool.execute(
            "INSERT INTO notificaciones (tipo, mensaje, entidad, entidad_id, detalle, usuario_id) VALUES (?, ?, ?, ?, ?, ?)",
            [tipo, mensaje, entidad || null, entidad_id || null, detalle || null, usuario_id]
        );
        return result.insertId;
    },

    async buscarPorId(id) {
        const [rows] = await pool.execute(
            "SELECT * FROM notificaciones WHERE id = ?",
            [id]
        );
        return rows[0] || null;
    },

    async obtenerPorUsuario(usuario_id) {
        const [rows] = await pool.execute(
            "SELECT * FROM notificaciones WHERE usuario_id = ? ORDER BY created_at DESC",
            [usuario_id]
        );
        return rows;
    },

    async contarNoLeidas(usuario_id) {
        const [rows] = await pool.execute(
            "SELECT COUNT(*) AS total FROM notificaciones WHERE usuario_id = ? AND leido = 0",
            [usuario_id]
        );
        return rows[0].total;
    },

    async marcarLeida(id) {
        const [result] = await pool.execute(
            "UPDATE notificaciones SET leido = 1 WHERE id = ?",
            [id]
        );
        return result.affectedRows;
    },

    async marcarTodasLeidas(usuario_id) {
        const [result] = await pool.execute(
            "UPDATE notificaciones SET leido = 1 WHERE usuario_id = ? AND leido = 0",
            [usuario_id]
        );
        return result.affectedRows;
    }
};

module.exports = Notificacion;
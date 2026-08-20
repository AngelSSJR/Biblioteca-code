const pool = require("../config/db");

const Rol = {
    async crear(nombre, descripcion, estado) {
        const [result] = await pool.execute(
            "INSERT INTO roles (nombre, descripcion, estado) VALUES (?, ?, ?)",
            [nombre, descripcion, estado || "Activo"]
        );
        return result.insertId;
    },

    async buscarPorId(id) {
        const [rows] = await pool.execute("SELECT * FROM roles WHERE id = ?", [id]);
        return rows[0] || null;
    },

    async buscarPorNombre(nombre) {
        const [rows] = await pool.execute("SELECT * FROM roles WHERE nombre = ?", [nombre]);
        return rows[0] || null;
    },

    async obtenerTodos() {
        const [rows] = await pool.execute("SELECT * FROM roles ORDER BY id ASC");
        return rows;
    },

    async actualizar(id, nombre, descripcion, estado) {
        const [result] = await pool.execute(
            "UPDATE roles SET nombre = ?, descripcion = ?, estado = ? WHERE id = ?",
            [nombre, descripcion, estado, id]
        );
        return result.affectedRows;
    },

    async eliminar(id) {
        const [result] = await pool.execute("DELETE FROM roles WHERE id = ?", [id]);
        return result.affectedRows;
    }
};

module.exports = Rol;
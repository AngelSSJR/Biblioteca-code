const pool = require("../config/db");

const Autor = {
    async crear(nombre, apellido, estado) {
        const [result] = await pool.execute(
            "INSERT INTO autores (nombre, apellido, estado) VALUES (?, ?, ?)",
            [nombre, apellido, estado || "Activo"]
        );
        return result.insertId;
    },

    async buscarPorId(id) {
        const [rows] = await pool.execute("SELECT * FROM autores WHERE id = ?", [id]);
        return rows[0] || null;
    },

    async buscarPorNombre(nombre, apellido) {
        const [rows] = await pool.execute(
            "SELECT * FROM autores WHERE nombre = ? AND apellido = ?",
            [nombre, apellido]
        );
        return rows[0] || null;
    },

    async obtenerTodos() {
        const [rows] = await pool.execute("SELECT * FROM autores ORDER BY id ASC");
        return rows;
    },

    async actualizar(id, nombre, apellido, estado) {
        const [result] = await pool.execute(
            "UPDATE autores SET nombre = ?, apellido = ?, estado = ? WHERE id = ?",
            [nombre, apellido, estado, id]
        );
        return result.affectedRows;
    },

    async eliminar(id) {
        const [result] = await pool.execute("DELETE FROM autores WHERE id = ?", [id]);
        return result.affectedRows;
    }
};

module.exports = Autor;
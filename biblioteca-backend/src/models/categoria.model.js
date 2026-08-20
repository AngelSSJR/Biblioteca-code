const pool = require("../config/db");

const Categoria = {
    async crear(nombre, descripcion, estado) {
        const [result] = await pool.execute(
            "INSERT INTO categorias (nombre, descripcion, estado) VALUES (?, ?, ?)",
            [nombre, descripcion, estado || "Activo"]
        );
        return result.insertId;
    },

    async buscarPorId(id) {
        const [rows] = await pool.execute("SELECT * FROM categorias WHERE id = ?", [id]);
        return rows[0] || null;
    },

    async buscarPorNombre(nombre) {
        const [rows] = await pool.execute("SELECT * FROM categorias WHERE nombre = ?", [nombre]);
        return rows[0] || null;
    },

    async obtenerTodos() {
        const [rows] = await pool.execute("SELECT * FROM categorias ORDER BY id ASC");
        return rows;
    },

    async actualizar(id, nombre, descripcion, estado) {
        const [result] = await pool.execute(
            "UPDATE categorias SET nombre = ?, descripcion = ?, estado = ? WHERE id = ?",
            [nombre, descripcion, estado, id]
        );
        return result.affectedRows;
    },

    async eliminar(id) {
        const [result] = await pool.execute("DELETE FROM categorias WHERE id = ?", [id]);
        return result.affectedRows;
    }
};

module.exports = Categoria;
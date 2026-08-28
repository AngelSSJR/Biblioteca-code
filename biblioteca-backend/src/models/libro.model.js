const pool = require("../config/db");

const Libro = {
    async crear(titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado) {
        const [result] = await pool.execute(
            `INSERT INTO libros (titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [titulo, autor_id, categoria_id, imagen || null, cantidad, disponibles, cantidad_perdida || 0, fecha_publicacion || null, anio_publicacion || null, isbn || null, idioma || "Español", estado || "Disponible"]
        );
        return result.insertId;
    },

    async buscarPorId(id) {
        const [rows] = await pool.execute(
            `SELECT l.*, a.nombre AS autor_nombre, a.apellido AS autor_apellido, c.nombre AS categoria_nombre
             FROM libros l
             LEFT JOIN autores a ON l.autor_id = a.id
             LEFT JOIN categorias c ON l.categoria_id = c.id
             WHERE l.id = ?`,
            [id]
        );
        return rows[0] || null;
    },

    async buscarPorIsbn(isbn) {
        const [rows] = await pool.execute("SELECT * FROM libros WHERE isbn = ? AND eliminado = 0", [isbn]);
        return rows[0] || null;
    },

    async buscarPorIsbnExcluirId(isbn, id) {
        const [rows] = await pool.execute("SELECT * FROM libros WHERE isbn = ? AND id != ? AND eliminado = 0", [isbn, id]);
        return rows[0] || null;
    },

    async obtenerTodos() {
        const [rows] = await pool.execute(
            `SELECT l.*, a.nombre AS autor_nombre, a.apellido AS autor_apellido, c.nombre AS categoria_nombre
             FROM libros l
             LEFT JOIN autores a ON l.autor_id = a.id
             LEFT JOIN categorias c ON l.categoria_id = c.id
             WHERE l.eliminado = 0
             ORDER BY l.id ASC`
        );
        return rows;
    },

    async buscar(termino) {
        const [rows] = await pool.execute(
            `SELECT l.*, a.nombre AS autor_nombre, a.apellido AS autor_apellido, c.nombre AS categoria_nombre
             FROM libros l
             LEFT JOIN autores a ON l.autor_id = a.id
             LEFT JOIN categorias c ON l.categoria_id = c.id
             WHERE l.eliminado = 0 AND (l.titulo LIKE ? OR a.nombre LIKE ? OR a.apellido LIKE ? OR l.isbn LIKE ?)
             ORDER BY l.id ASC`,
            [`%${termino}%`, `%${termino}%`, `%${termino}%`, `%${termino}%`]
        );
        return rows;
    },

    async actualizar(id, titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado) {
        const [result] = await pool.execute(
            `UPDATE libros SET titulo = ?, autor_id = ?, categoria_id = ?, imagen = ?, cantidad = ?, disponibles = ?, cantidad_perdida = ?, fecha_publicacion = ?, anio_publicacion = ?, isbn = ?, idioma = ?, estado = ? WHERE id = ?`,
            [titulo, autor_id, categoria_id, imagen || null, cantidad, disponibles, cantidad_perdida || 0, fecha_publicacion || null, anio_publicacion || null, isbn || null, idioma || "Español", estado || "Disponible", id]
        );
        return result.affectedRows;
    },

    async eliminar(id) {
        const [result] = await pool.execute(
            "UPDATE libros SET estado = 'Inactivo', eliminado = 1 WHERE id = ?",
            [id]
        );
        return result.affectedRows;
    }
};

module.exports = Libro;
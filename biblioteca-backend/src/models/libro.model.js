const pool = require("../config/db");

// =============================================
// libro.model.js — ACCESO A DATOS DE LIBROS
// =============================================
// Capa SQL pura de la entidad "libros".
//
// ELIMINACIÓN LÓGICA (SOFT DELETE) — clave para la exposición:
//   Cuando se "elimina" un libro, NO se borra la fila (DELETE).
//   En su lugar se pone eliminado = 1 y estado = 'Inactivo'.
//   ¿Por qué?
//     1. Los préstamos, devoluciones y pérdidas asociadas apuntan al
//        libro por su id (llave foránea). Si borráramos la fila, se
//        rompería el historial (y MySQL daría error de FK).
//     2. Se conserva el historial completo de movimientos del libro.
//   Para "ocultar" un libro eliminado, TODAS las consultas de listado
//   filtran con WHERE eliminado = 0.
//
// IMAGEN:
//   La portada se guarda como base64 en LONGTEXT (se envía como JSON).
//   Por eso el servidor tiene límite de body de 10 MB en app.js.
//
// FK: autor_id → autores(id), categoria_id → categorias(id)
// =============================================

const Libro = {
    // Crea un libro. devuelve el id autogenerado (insertId).
    // imagen/optional fields se guardan como NULL si no se envían.
    async crear(titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado) {
        const [result] = await pool.execute(
            `INSERT INTO libros (titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [titulo, autor_id, categoria_id, imagen || null, cantidad, disponibles, cantidad_perdida || 0, fecha_publicacion || null, anio_publicacion || null, isbn || null, idioma || "Español", estado || "Disponible"]
        );
        return result.insertId;
    },

    // Obtiene UN libro por id con el nombre del autor y la categoría
    // (JOINs). No filtra por eliminado porque el controlador lo usa
    // también internamente (para notificaciones, actualizaciones...).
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

    // Busca un libro por ISBN (solo NO eliminados,
    // para validar que el ISBN no se repita al crear)
    async buscarPorIsbn(isbn) {
        const [rows] = await pool.execute("SELECT * FROM libros WHERE isbn = ? AND eliminado = 0", [isbn]);
        return rows[0] || null;
    },

    // Igual que arriba pero excluye un id (usado al EDITAR:
    // evita que el propio libro cuente como "duplicado")
    async buscarPorIsbnExcluirId(isbn, id) {
        const [rows] = await pool.execute("SELECT * FROM libros WHERE isbn = ? AND id != ? AND eliminado = 0", [isbn, id]);
        return rows[0] || null;
    },

    // Lista todos los libros NO eliminados (el catálogo visible)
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

    // Búsqueda por texto (título, autor, ISBN)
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

    // Actualiza un libro.
    // OJO: imagen puede venir como null (si el frontend no la envía).
    // El controlador se encarga de conservar la imagen previa en ese caso,
    // para no borrar la portada por accidente.
    async actualizar(id, titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado) {
        const [result] = await pool.execute(
            `UPDATE libros SET titulo = ?, autor_id = ?, categoria_id = ?, imagen = ?, cantidad = ?, disponibles = ?, cantidad_perdida = ?, fecha_publicacion = ?, anio_publicacion = ?, isbn = ?, idioma = ?, estado = ? WHERE id = ?`,
            [titulo, autor_id, categoria_id, imagen || null, cantidad, disponibles, cantidad_perdida || 0, fecha_publicacion || null, anio_publicacion || null, isbn || null, idioma || "Español", estado || "Disponible", id]
        );
        return result.affectedRows;
    },

    // =============================================
    // ELIMINACIÓN LÓGICA (SOFT DELETE)
    // En vez de DELETE, marca eliminado = 1 y estado = 'Inactivo'.
    // La fila y su historial (préstamos/devoluciones/pérdidas) se conservan.
    // =============================================
    async eliminar(id) {
        const [result] = await pool.execute(
            "UPDATE libros SET estado = 'Inactivo', eliminado = 1 WHERE id = ?",
            [id]
        );
        return result.affectedRows;
    }
};

module.exports = Libro;
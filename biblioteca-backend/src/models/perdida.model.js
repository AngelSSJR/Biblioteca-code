const pool = require("../config/db");

const Perdida = {
    async crear(usuario_id, libro_id, cantidad, fecha, motivo, estado) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [result] = await connection.execute(
                "INSERT INTO perdidas (usuario_id, libro_id, cantidad, fecha, motivo, estado) VALUES (?, ?, ?, ?, ?, ?)",
                [usuario_id, libro_id, cantidad, fecha, motivo, estado || "Reportada"]
            );

            await connection.execute(
                "UPDATE libros SET cantidad_perdida = cantidad_perdida + ?, disponibles = disponibles - ? WHERE id = ? AND disponibles >= ?",
                [cantidad, cantidad, libro_id, cantidad]
            );

            await connection.commit();
            return result.insertId;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },

    async buscarPorId(id) {
        const [rows] = await pool.execute(
            `SELECT p.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                    l.titulo AS libro_titulo, l.isbn AS libro_isbn,
                    a.nombre AS libro_autor_nombre, a.apellido AS libro_autor_apellido
             FROM perdidas p
             LEFT JOIN usuarios u ON p.usuario_id = u.id
             LEFT JOIN libros l ON p.libro_id = l.id
             LEFT JOIN autores a ON l.autor_id = a.id
             WHERE p.id = ?`,
            [id]
        );
        return rows[0] || null;
    },

    async obtenerTodas() {
        const [rows] = await pool.execute(
            `SELECT p.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                    l.titulo AS libro_titulo, l.isbn AS libro_isbn,
                    a.nombre AS libro_autor_nombre, a.apellido AS libro_autor_apellido
             FROM perdidas p
             LEFT JOIN usuarios u ON p.usuario_id = u.id
             LEFT JOIN libros l ON p.libro_id = l.id
             LEFT JOIN autores a ON l.autor_id = a.id
             ORDER BY p.id ASC`
        );
        return rows;
    },

    async actualizar(id, usuario_id, libro_id, cantidad, fecha, motivo, estado) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [actual] = await connection.execute(
                "SELECT usuario_id, libro_id, cantidad, estado FROM perdidas WHERE id = ?",
                [id]
            );

            if (actual[0] && actual[0].estado !== "Resuelta" && estado === "Resuelta") {
                await connection.execute(
                    "UPDATE libros SET cantidad_perdida = cantidad_perdida - ?, disponibles = disponibles + ? WHERE id = ?",
                    [actual[0].cantidad, actual[0].cantidad, actual[0].libro_id]
                );
            }

            if (actual[0] && actual[0].estado === "Resuelta" && estado !== "Resuelta") {
                await connection.execute(
                    "UPDATE libros SET cantidad_perdida = cantidad_perdida + ?, disponibles = disponibles - ? WHERE id = ? AND disponibles >= ?",
                    [actual[0].cantidad, actual[0].cantidad, actual[0].libro_id, actual[0].cantidad]
                );
            }

            await connection.execute(
                "UPDATE perdidas SET usuario_id = ?, libro_id = ?, cantidad = ?, fecha = ?, motivo = ?, estado = ? WHERE id = ?",
                [usuario_id, libro_id, cantidad, fecha, motivo, estado, id]
            );

            await connection.commit();
            return true;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }
};

module.exports = Perdida;
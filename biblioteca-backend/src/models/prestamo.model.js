const pool = require("../config/db");

async function agregarLibros(prestamos) {
    if (prestamos.length === 0) return prestamos;
    const ids = prestamos.map((p) => p.id);
    const placeholders = ids.map(() => "?").join(",");
    const [libros] = await pool.execute(
        `SELECT pl.*, l.titulo AS libro_titulo, l.isbn AS libro_isbn,
                l.fecha_publicacion AS libro_fecha_publicacion,
                a.nombre AS libro_autor_nombre, a.apellido AS libro_autor_apellido,
                c.nombre AS libro_categoria_nombre
         FROM prestamo_libros pl
         LEFT JOIN libros l ON pl.libro_id = l.id
         LEFT JOIN autores a ON l.autor_id = a.id
         LEFT JOIN categorias c ON l.categoria_id = c.id
         WHERE pl.prestamo_id IN (${placeholders})`,
        ids
    );
    const librosPorPrestamo = {};
    for (const libro of libros) {
        if (!librosPorPrestamo[libro.prestamo_id]) {
            librosPorPrestamo[libro.prestamo_id] = [];
        }
        librosPorPrestamo[libro.prestamo_id].push(libro);
    }
    return prestamos.map((p) => ({
        ...p,
        libros: librosPorPrestamo[p.id] || [],
    }));
}

const Prestamo = {
    async crear(usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado, libros) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [prestamoResult] = await connection.execute(
                "INSERT INTO prestamos (usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado) VALUES (?, ?, ?, ?, ?)",
                [usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado || "Prestado"]
            );
            const prestamoId = prestamoResult.insertId;

            for (const libro of libros) {
                await connection.execute(
                    "INSERT INTO prestamo_libros (prestamo_id, libro_id, cantidad) VALUES (?, ?, ?)",
                    [prestamoId, libro.libro_id, libro.cantidad]
                );

                await connection.execute(
                    "UPDATE libros SET disponibles = disponibles - ? WHERE id = ? AND disponibles >= ?",
                    [libro.cantidad, libro.libro_id, libro.cantidad]
                );
            }

            await connection.commit();
            return prestamoId;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },

    async buscarPorId(id) {
        const [prestamos] = await pool.execute(
            `SELECT p.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                    u.correo AS usuario_correo, u.telefono AS usuario_telefono
             FROM prestamos p
             LEFT JOIN usuarios u ON p.usuario_id = u.id
             WHERE p.id = ?`,
            [id]
        );
        if (!prestamos[0]) return null;

        const [libros] = await pool.execute(
            `SELECT pl.*, l.titulo AS libro_titulo, l.isbn AS libro_isbn,
                    l.fecha_publicacion AS libro_fecha_publicacion,
                    a.nombre AS libro_autor_nombre, a.apellido AS libro_autor_apellido,
                    c.nombre AS libro_categoria_nombre
             FROM prestamo_libros pl
             LEFT JOIN libros l ON pl.libro_id = l.id
             LEFT JOIN autores a ON l.autor_id = a.id
             LEFT JOIN categorias c ON l.categoria_id = c.id
             WHERE pl.prestamo_id = ?`,
            [id]
        );

        return { ...prestamos[0], libros };
    },

    async obtenerTodos() {
        const [rows] = await pool.execute(
            `SELECT p.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                    u.correo AS usuario_correo, u.telefono AS usuario_telefono
             FROM prestamos p
             LEFT JOIN usuarios u ON p.usuario_id = u.id
             ORDER BY p.id ASC`
        );
        return await agregarLibros(rows);
    },

    async buscarPorEstado(estado) {
        const [rows] = await pool.execute(
            `SELECT p.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                    u.correo AS usuario_correo, u.telefono AS usuario_telefono
             FROM prestamos p
             LEFT JOIN usuarios u ON p.usuario_id = u.id
             WHERE p.estado = ?
             ORDER BY p.id ASC`,
            [estado]
        );
        return await agregarLibros(rows);
    },

    async buscarPorFechas(fechaInicio, fechaFin) {
        const [rows] = await pool.execute(
            `SELECT p.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                    u.correo AS usuario_correo, u.telefono AS usuario_telefono
             FROM prestamos p
             LEFT JOIN usuarios u ON p.usuario_id = u.id
             WHERE p.fecha_prestamo >= ? AND p.fecha_prestamo <= ?
             ORDER BY p.id ASC`,
            [fechaInicio, fechaFin]
        );
        return await agregarLibros(rows);
    },

    async actualizar(id, usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado) {
        const [result] = await pool.execute(
            "UPDATE prestamos SET usuario_id = ?, registrado_por = ?, fecha_prestamo = ?, fecha_devolucion = ?, estado = ? WHERE id = ?",
            [usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado, id]
        );
        return result.affectedRows;
    },

    async eliminar(id) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [libros] = await connection.execute(
                "SELECT libro_id, cantidad FROM prestamo_libros WHERE prestamo_id = ?",
                [id]
            );

            for (const libro of libros) {
                await connection.execute(
                    "UPDATE libros SET disponibles = disponibles + ? WHERE id = ?",
                    [libro.cantidad, libro.libro_id]
                );
            }

            await connection.execute("DELETE FROM prestamo_libros WHERE prestamo_id = ?", [id]);
            await connection.execute("DELETE FROM prestamos WHERE id = ?", [id]);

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

module.exports = Prestamo;
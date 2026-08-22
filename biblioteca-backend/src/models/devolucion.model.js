const pool = require("../config/db");

const Devolucion = {
    async crear(prestamo_id, usuario_id, libro_id, cantidad, fecha_prestamo, fecha_devolucion, fecha_real_devolucion, estado) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            await connection.execute(
                `INSERT INTO devoluciones (prestamo_id, usuario_id, libro_id, cantidad, fecha_prestamo, fecha_devolucion, fecha_real_devolucion, estado)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [prestamo_id, usuario_id, libro_id, cantidad, fecha_prestamo, fecha_devolucion, fecha_real_devolucion, estado || "Devuelto"]
            );

            await connection.execute(
                "UPDATE libros SET disponibles = disponibles + ? WHERE id = ?",
                [cantidad, libro_id]
            );

            const [detalles] = await connection.execute(
                "SELECT libro_id, cantidad FROM prestamo_libros WHERE prestamo_id = ?",
                [prestamo_id]
            );

            const [devoluciones] = await connection.execute(
                "SELECT libro_id, SUM(cantidad) AS total_devuelto FROM devoluciones WHERE prestamo_id = ? GROUP BY libro_id",
                [prestamo_id]
            );

            const devMap = {};
            for (const d of devoluciones) {
                devMap[d.libro_id] = d.total_devuelto;
            }

            let todosDevueltos = true;
            for (const detalle of detalles) {
                const devuelto = devMap[detalle.libro_id] || 0;
                if (devuelto < detalle.cantidad) {
                    todosDevueltos = false;
                    break;
                }
            }

            if (todosDevueltos) {
                await connection.execute(
                    "UPDATE prestamos SET estado = 'Devuelto' WHERE id = ?",
                    [prestamo_id]
                );
            } else {
                await connection.execute(
                    "UPDATE prestamos SET estado = 'Prestado' WHERE id = ?",
                    [prestamo_id]
                );
            }

            await connection.commit();
            return true;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },

    async buscarPorId(id) {
        const [rows] = await pool.execute(
            `SELECT d.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                    l.titulo AS libro_titulo, l.isbn AS libro_isbn,
                    a.nombre AS libro_autor_nombre, a.apellido AS libro_autor_apellido,
                    p.estado AS prestamo_estado
             FROM devoluciones d
             LEFT JOIN usuarios u ON d.usuario_id = u.id
             LEFT JOIN libros l ON d.libro_id = l.id
             LEFT JOIN autores a ON l.autor_id = a.id
             LEFT JOIN prestamos p ON d.prestamo_id = p.id
             WHERE d.id = ?`,
            [id]
        );
        return rows[0] || null;
    },

    async obtenerTodas() {
        const [rows] = await pool.execute(
            `SELECT d.*, u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                    l.titulo AS libro_titulo, l.isbn AS libro_isbn,
                    a.nombre AS libro_autor_nombre, a.apellido AS libro_autor_apellido,
                    p.estado AS prestamo_estado
             FROM devoluciones d
             LEFT JOIN usuarios u ON d.usuario_id = u.id
             LEFT JOIN libros l ON d.libro_id = l.id
             LEFT JOIN autores a ON l.autor_id = a.id
             LEFT JOIN prestamos p ON d.prestamo_id = p.id
             ORDER BY d.id ASC`
        );
        return rows;
    },

    async buscarPorPrestamo(prestamo_id) {
        const [rows] = await pool.execute(
            "SELECT * FROM devoluciones WHERE prestamo_id = ?",
            [prestamo_id]
        );
        return rows;
    }
};

module.exports = Devolucion;
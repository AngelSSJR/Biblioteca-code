const pool = require("../config/db");

// =============================================
// prestamo.model.js — ACCESO A DATOS DE PRÉSTAMOS
// =============================================
// Capa SQL pura. Solo consultas a las tablas:
//   prestamos (el préstamo en sí)
//   prestamo_libros (tabla INTERMEDIA: qué libros incluye cada préstamo)
//   libros (para ajustar el stock: disponibles)
//
// Tabla intermedia prestamo_libros por relación MUCHOS-A-MUCHOS:
//   Un préstamo puede tener VARIOS libros, y un libro puede aparecer en
//   VARIOS préstamos. Eso se modela con la tabla intermedia
//   (prestamo_id, libro_id, cantidad).
//
// TRANSACCIONES (punto clave para la exposición):
//   Un préstamo NO es una sola operación. Implica:
//     1. INSERT en prestamos
//     2. INSERT en prestamo_libros (por cada libro)
//     3. UPDATE del stock en libros (disponibles - cantidad)
//   Si cualquiera de esas falla, la BD NO debe quedar "a medias".
//   Por eso se usa una TRANSACCIÓN:
//     beginTransaction() → si todo OK commit() (se guarda todo)
//                        → si algo falla rollback() (se revierte todo)
// =============================================

// Esta función recorre los préstamos y le agrega su lista de libros
// (resultado de la tabla intermedia) a cada uno, usando un SOLO query
// optimizado con IN (...). Devuelve cada préstamo con un campo "libros".
async function agregarLibros(prestamos) {
    if (prestamos.length === 0) return prestamos;

    // 1. Recolectar los ids de todos los préstamos
    const ids = prestamos.map((p) => p.id);
    // Ej: 3 ids → placeholders = "?,?,?"
    const placeholders = ids.map(() => "?").join(",");

    // 2. Un SOLO SELECT que trae los libros de TODOS los préstamos del listado.
    //    JOIN con libros, autores, categorias para traer datos legibles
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

    // 3. Agrupar los libros por préstamo usando un objeto { prestamo_id: [libros] }
    const librosPorPrestamo = {};
    for (const libro of libros) {
        if (!librosPorPrestamo[libro.prestamo_id]) {
            librosPorPrestamo[libro.prestamo_id] = [];
        }
        librosPorPrestamo[libro.prestamo_id].push(libro);
    }

    // 4. Adjuntar a cada préstamo su lista de libros
    return prestamos.map((p) => ({
        ...p,
        libros: librosPorPrestamo[p.id] || [],
    }));
}

const Prestamo = {
    // =============================================
    // crear() — INSERT de préstamo + libros + descuento de stock
    // Usa TRANSACCIÓN: todo o nada.
    // =============================================
    async crear(usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado, libros) {
        // 1. Tomar una conexión DEDICADA (el pool nos da una libre)
        const connection = await pool.getConnection();
        try {
            // 2. Iniciar transacción: a partir de aquí, nada se guarda
            //    definitivamente hasta hacer commit()
            await connection.beginTransaction();

            // 3. INSERT del préstamo principal
            const [prestamoResult] = await connection.execute(
                "INSERT INTO prestamos (usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado) VALUES (?, ?, ?, ?, ?)",
                [usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado || "Prestado"]
            );
            const prestamoId = prestamoResult.insertId;

            // 4. Por cada libro:
            //    a) Registrarlo en la tabla intermedia prestamo_libros
            //    b) Descontar la cantidad del campo "disponibles" del libro
            //       (UPDATE ... WHERE disponibles >= ? evita stock negativo)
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

            // 5. Todo salió bien → commit(): se guardan TODOS los cambios de golpe
            await connection.commit();
            return prestamoId;
        } catch (error) {
            // Algo falló → rollback(): se REVIERTEN todos los cambios parciales.
            // Ej: si el 3º libro falla, se deshacen el préstamo y los 2 primeros libros.
            await connection.rollback();
            throw error;
        } finally {
            // Siempre devolver la conexión al pool (si no, se agotan)
            connection.release();
        }
    },

    // Obtiene un préstamo por id con los datos del usuario (JOIN)
    // y luego su lista de libros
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

        // Traer los libros del préstamo con datos legibles (JOINs)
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

    // Lista todos los préstamos (JOIN con usuarios) + libros de cada uno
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

    // Lista préstamos filtrando por estado (Prestado/Devuelto/Vencido/Cancelado)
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

    // Lista préstamos dentro de un rango de fechas (fecha_prestamo)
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

    // Actualiza los datos del préstamo
    async actualizar(id, usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado) {
        const [result] = await pool.execute(
            "UPDATE prestamos SET usuario_id = ?, registrado_por = ?, fecha_prestamo = ?, fecha_devolucion = ?, estado = ? WHERE id = ?",
            [usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado, id]
        );
        return result.affectedRows;
    },

    // =============================================
    // eliminar() — borra el préstamo y DEVUELVE el stock a los libros
    // También transacción: si falla, no debe descontar/restaurar a medias
    // =============================================
    async eliminar(id) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // 1. Saber qué libros tenía el préstamo (para devolver stock)
            const [libros] = await connection.execute(
                "SELECT libro_id, cantidad FROM prestamo_libros WHERE prestamo_id = ?",
                [id]
            );

            // 2. Devolver el stock: disponibles vuelve a su valor original
            for (const libro of libros) {
                await connection.execute(
                    "UPDATE libros SET disponibles = disponibles + ? WHERE id = ?",
                    [libro.cantidad, libro.libro_id]
                );
            }

            // 3. Borrar la tabla intermedia y el préstamo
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
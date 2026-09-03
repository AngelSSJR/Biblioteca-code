const Prestamo = require("../models/prestamo.model");
const Usuario = require("../models/usuario.model");
const Libro = require("../models/libro.model");
const { notificarAdministradores, detalleDe, detalleCambioDe } = require("../utils/notificador");

// =============================================
// prestamo.controller.js — LÓGICA DE NEGOCIO DE PRÉSTAMOS
// =============================================
//
// El controlador es la capa intermedia entre la ruta y el modelo:
//   1. Recibe los datos de la petición (req.body, req.params)
//   2. Valida reglas de negocio contra la BD (¿existe el usuario?
//      ¿hay stock suficiente?)
//   3. Llama al modelo para ejecutar el SQL
//   4. Respuesta uniforme: { success, message, data }
//
// Flujo de una petición:
//   Ruta (prestamo.routes.js) → Middleware de validación → AQUÍ → Modelo → MySQL
//
// Punto clave para la exposición:
//   El controlador NO contiene SQL directo. Solo "orquesta" llamadas
//   a los modelos y decide la respuesta. (Patrón MVC)
// =============================================

const prestamoController = {
    // POST /api/prestamos — crear un préstamo
    // Indispensable: valida existencia de usuario Y stock disponible de CADA libro
    async crear(req, res, next) {
        try {
            // 1. Extraer los datos del body
            const { usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado, libros } = req.body;

            // Regla de negocio: un préstamo debe tener al menos 1 libro
            if (!libros || libros.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Debe incluir al menos un libro en el préstamo"
                });
            }

            // Regla de negocio: las fechas deben ser válidas y coherentes.
            // La fecha de devolución no puede ser anterior a la de préstamo.
            const fechaP = new Date(fecha_prestamo + "T00:00:00");
            const fechaD = new Date(fecha_devolucion + "T00:00:00");
            if (isNaN(fechaP.getTime()) || isNaN(fechaD.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Las fechas de préstamo y devolución no son válidas"
                });
            }
            if (fechaD < fechaP) {
                return res.status(400).json({
                    success: false,
                    message: "La fecha de devolución no puede ser anterior a la fecha de préstamo"
                });
            }

            // 2. Validar que el usuario exista en la BD
            const usuario = await Usuario.buscarPorId(usuario_id);
            if (!usuario) {
                return res.status(400).json({
                    success: false,
                    message: "El usuario especificado no existe"
                });
            }

            // 3. Validar cada libro: que exista y que haya stock suficiente
            for (const libro of libros) {
                const libroData = await Libro.buscarPorId(libro.libro_id);
                if (!libroData) {
                    return res.status(400).json({
                        success: false,
                        message: `El libro con ID ${libro.libro_id} no existe`
                    });
                }

                // Control de inventario: disponibles >= cantidad solicitada
                if (libroData.disponibles < libro.cantidad) {
                    return res.status(400).json({
                        success: false,
                        message: `No hay suficientes ejemplares disponibles de "${libroData.titulo}". Disponibles: ${libroData.disponibles}, Solicitados: ${libro.cantidad}`
                    });
                }
            }

            // 4. Ya validado: crear el préstamo. El modelo usa una TRANSACCIÓN
            //    (inserta el préstamo + descuenta stock de cada libro de forma atómica)
            const id = await Prestamo.crear(usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado, libros);
            const prestamo = await Prestamo.buscarPorId(id);

            // 5. Notificación automática al equipo (admins + bibliotecarios)
            await notificarAdministradores(
                "NUEVO_PRESTAMO",
                `Nuevo préstamo #${id} registrado para ${usuario.nombre} ${usuario.apellido}`,
                { entidad: "prestamo", entidad_id: id, detalle: detalleDe(prestamo) }
            );

            // 6. Si algún libro quedó SIN stock, se genera una alerta extra
            for (const libro of libros) {
                const libroActualizado = await Libro.buscarPorId(libro.libro_id);
                if (libroActualizado && libroActualizado.disponibles === 0) {
                    await notificarAdministradores(
                        "BAJA_DISPONIBILIDAD",
                        `El libro "${libroActualizado.titulo}" quedó sin ejemplares disponibles`
                    );
                }
            }

            // 7. Respuesta exitosa con el préstamo creado
            res.status(201).json({
                success: true,
                message: "Préstamo registrado correctamente",
                data: prestamo
            });
        } catch (error) {
            // Envía el error al middleware central de errores
            next(error);
        }
    },

    // GET /api/prestamos — listar préstamos con filtros opcionales
    // Filtros por query string: ?estado=Devuelto ó ?fechaInicio=&fechaFin=
    async obtenerTodos(req, res, next) {
        try {
            // req.query trae los parámetros de la URL (después del "?")
            const { estado, fechaInicio, fechaFin } = req.query;
            let prestamos;

            // Según el filtro pedido, usamos un método u otro del modelo
            if (estado) {
                prestamos = await Prestamo.buscarPorEstado(estado);
            } else if (fechaInicio && fechaFin) {
                prestamos = await Prestamo.buscarPorFechas(fechaInicio, fechaFin);
            } else {
                prestamos = await Prestamo.obtenerTodos();
            }

            res.status(200).json({
                success: true,
                data: prestamos
            });
        } catch (error) {
            next(error);
        }
    },

    // GET /api/prestamos/:id — obtener UN préstamo con sus libros
    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params; // :id de la URL
            const prestamo = await Prestamo.buscarPorId(id);

            if (!prestamo) {
                return res.status(404).json({
                    success: false,
                    message: "Préstamo no encontrado"
                });
            }

            res.status(200).json({
                success: true,
                data: prestamo
            });
        } catch (error) {
            next(error);
        }
    },

    // PUT /api/prestamos/:id — actualizar un préstamo
    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado } = req.body;

            // Verificar que el préstamo exista antes de actualizar
            const existente = await Prestamo.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Préstamo no encontrado"
                });
            }

            // Verificar que el usuario del préstamo exista
            const usuario = await Usuario.buscarPorId(usuario_id);
            if (!usuario) {
                return res.status(400).json({
                    success: false,
                    message: "El usuario especificado no existe"
                });
            }

            // Actualizar y volver a traer el préstamo para responder con datos frescos
            await Prestamo.actualizar(id, usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado);
            const prestamo = await Prestamo.buscarPorId(id);

            // Notificación automática de actualización (con la diferencia anterior → nuevo)
            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó el préstamo #${id}`,
                { entidad: "prestamo", entidad_id: id, detalle: detalleCambioDe(existente, prestamo) }
            );

            res.status(200).json({
                success: true,
                message: "Préstamo actualizado correctamente",
                data: prestamo
            });
        } catch (error) {
            next(error);
        }
    },

    // DELETE /api/prestamos/:id — eliminar un préstamo
    // El modelo devuelve el stock a los libros antes de borrar el registro.
    async eliminar(req, res, next) {
        try {
            const { id } = req.params;

            const existente = await Prestamo.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Préstamo no encontrado"
                });
            }

            // Elimina el préstamo (y devuelve stock en una transacción)
            await Prestamo.eliminar(id);

            await notificarAdministradores(
                "REGISTRO_ELIMINADO",
                `Se eliminó el préstamo #${id}`,
                { entidad: "prestamo", entidad_id: id, detalle: detalleDe(existente) }
            );

            res.status(200).json({
                success: true,
                message: "Préstamo eliminado correctamente"
            });
        } catch (error) {
            // Si el préstamo tiene DEVOLUCIONES asociadas, MySQL lanza este error
            // (violación de llave foránea). Lo convertimos en un mensaje claro
            // en vez de dejar que el usuario vea un error 500 genérico.
            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    success: false,
                    message: "No se puede eliminar el préstamo porque tiene devoluciones asociadas"
                });
            }
            next(error);
        }
    }
};

module.exports = prestamoController;
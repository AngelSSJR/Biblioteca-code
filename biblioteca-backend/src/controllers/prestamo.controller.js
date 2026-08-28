const Prestamo = require("../models/prestamo.model");
const Usuario = require("../models/usuario.model");
const Libro = require("../models/libro.model");
const { notificarAdministradores, detalleDe } = require("../utils/notificador");

const prestamoController = {
    async crear(req, res, next) {
        try {
            const { usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado, libros } = req.body;

            if (!libros || libros.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Debe incluir al menos un libro en el préstamo"
                });
            }

            const usuario = await Usuario.buscarPorId(usuario_id);
            if (!usuario) {
                return res.status(400).json({
                    success: false,
                    message: "El usuario especificado no existe"
                });
            }

            for (const libro of libros) {
                const libroData = await Libro.buscarPorId(libro.libro_id);
                if (!libroData) {
                    return res.status(400).json({
                        success: false,
                        message: `El libro con ID ${libro.libro_id} no existe`
                    });
                }

                if (libroData.disponibles < libro.cantidad) {
                    return res.status(400).json({
                        success: false,
                        message: `No hay suficientes ejemplares disponibles de "${libroData.titulo}". Disponibles: ${libroData.disponibles}, Solicitados: ${libro.cantidad}`
                    });
                }
            }

            const id = await Prestamo.crear(usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado, libros);
            const prestamo = await Prestamo.buscarPorId(id);

            await notificarAdministradores(
                "NUEVO_PRESTAMO",
                `Nuevo préstamo #${id} registrado para ${usuario.nombre} ${usuario.apellido}`,
                { entidad: "prestamo", entidad_id: id, detalle: detalleDe(prestamo) }
            );

            for (const libro of libros) {
                const libroActualizado = await Libro.buscarPorId(libro.libro_id);
                if (libroActualizado && libroActualizado.disponibles === 0) {
                    await notificarAdministradores(
                        "BAJA_DISPONIBILIDAD",
                        `El libro "${libroActualizado.titulo}" quedó sin ejemplares disponibles`
                    );
                }
            }

            res.status(201).json({
                success: true,
                message: "Préstamo registrado correctamente",
                data: prestamo
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerTodos(req, res, next) {
        try {
            const { estado, fechaInicio, fechaFin } = req.query;
            let prestamos;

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

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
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

    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado } = req.body;

            const existente = await Prestamo.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Préstamo no encontrado"
                });
            }

            const usuario = await Usuario.buscarPorId(usuario_id);
            if (!usuario) {
                return res.status(400).json({
                    success: false,
                    message: "El usuario especificado no existe"
                });
            }

            await Prestamo.actualizar(id, usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, estado);
            const prestamo = await Prestamo.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó el préstamo #${id}`,
                { entidad: "prestamo", entidad_id: id, detalle: detalleDe(prestamo) }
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
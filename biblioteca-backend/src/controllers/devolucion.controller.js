const Devolucion = require("../models/devolucion.model");
const Prestamo = require("../models/prestamo.model");
const Usuario = require("../models/usuario.model");
const Libro = require("../models/libro.model");
const { notificarAdministradores, detalleDe } = require("../utils/notificador");

const devolucionController = {
    async crear(req, res, next) {
        try {
            const { prestamo_id, libro_id, cantidad, fecha_real_devolucion } = req.body;

            const prestamo = await Prestamo.buscarPorId(prestamo_id);
            if (!prestamo) {
                return res.status(404).json({
                    success: false,
                    message: "El préstamo especificado no existe"
                });
            }

            if (prestamo.estado === "Devuelto") {
                return res.status(400).json({
                    success: false,
                    message: "Este préstamo ya fue devuelto completamente"
                });
            }

            if (prestamo.estado === "Cancelado") {
                return res.status(400).json({
                    success: false,
                    message: "No se puede registrar una devolución de un préstamo cancelado"
                });
            }

            const libro = await Libro.buscarPorId(libro_id);
            if (!libro) {
                return res.status(400).json({
                    success: false,
                    message: "El libro especificado no existe"
                });
            }

            const detalle = prestamo.libros.find(l => l.libro_id === libro_id);
            if (!detalle) {
                return res.status(400).json({
                    success: false,
                    message: "El libro especificado no pertenece a este préstamo"
                });
            }

            const devolucionesExistentes = await Devolucion.buscarPorPrestamo(prestamo_id);
            const yaDevuelto = devolucionesExistentes
                .filter(d => d.libro_id === libro_id)
                .reduce((sum, d) => sum + d.cantidad, 0);

            const cantidadADevolver = cantidad || 1;
            const totalNecesario = yaDevuelto + cantidadADevolver;

            if (totalNecesario > detalle.cantidad) {
                return res.status(400).json({
                    success: false,
                    message: `No se pueden devolver ${cantidadADevolver} ejemplares. Ya se devolvieron ${yaDevuelto} de ${detalle.cantidad} prestados`
                });
            }

            let estado = "Devuelto";
            if (totalNecesario < detalle.cantidad) {
                estado = "Parcial";
            }

            await Devolucion.crear(
                prestamo_id,
                prestamo.usuario_id,
                libro_id,
                cantidadADevolver,
                prestamo.fecha_prestamo,
                prestamo.fecha_devolucion,
                fecha_real_devolucion,
                estado
            );

            const prestamoActualizado = await Prestamo.buscarPorId(prestamo_id);

            await notificarAdministradores(
                "DEVOLUCION",
                `Devolución de ${cantidadADevolver} ejemplar(es) de "${libro.titulo}" (préstamo #${prestamo_id})`,
                {
                    entidad: "devolucion",
                    entidad_id: null,
                    detalle: JSON.stringify({
                        libro: libro.titulo,
                        cantidad: cantidadADevolver,
                        prestamo_id,
                        usuario: `${prestamo.usuario_nombre || ""} ${prestamo.usuario_apellido || ""}`.trim(),
                        fecha_real_devolucion
                    })
                }
            );

            res.status(201).json({
                success: true,
                message: "Devolución registrada correctamente",
                data: {
                    prestamo: prestamoActualizado
                }
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerTodas(req, res, next) {
        try {
            const devoluciones = await Devolucion.obtenerTodas();
            res.status(200).json({
                success: true,
                data: devoluciones
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
            const devolucion = await Devolucion.buscarPorId(id);

            if (!devolucion) {
                return res.status(404).json({
                    success: false,
                    message: "Devolución no encontrada"
                });
            }

            res.status(200).json({
                success: true,
                data: devolucion
            });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = devolucionController;
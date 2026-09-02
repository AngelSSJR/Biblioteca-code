const Perdida = require("../models/perdida.model");
const Usuario = require("../models/usuario.model");
const Libro = require("../models/libro.model");
const { notificarAdministradores, detalleDe, detalleCambioDe } = require("../utils/notificador");

const perdidaController = {
    async crear(req, res, next) {
        try {
            const { usuario_id, libro_id, cantidad, fecha, motivo, estado } = req.body;
            const cantidadReportada = cantidad || 1;

            const usuario = await Usuario.buscarPorId(usuario_id);
            if (!usuario) {
                return res.status(400).json({
                    success: false,
                    message: "El usuario especificado no existe"
                });
            }

            const libro = await Libro.buscarPorId(libro_id);
            if (!libro) {
                return res.status(400).json({
                    success: false,
                    message: "El libro especificado no existe"
                });
            }

            if (libro.disponibles < cantidadReportada) {
                return res.status(400).json({
                    success: false,
                    message: `No hay suficientes ejemplares disponibles para reportar como perdidos. Disponibles: ${libro.disponibles}, Reportados: ${cantidadReportada}`
                });
            }

            const id = await Perdida.crear(usuario_id, libro_id, cantidadReportada, fecha, motivo, estado);
            const perdida = await Perdida.buscarPorId(id);

            await notificarAdministradores(
                "LIBRO_PERDIDO",
                `Pérdida reportada de ${cantidadReportada} ejemplar(es) de "${libro.titulo}" (motivo: ${motivo || "No especificado"})`,
                {
                    entidad: "perdida",
                    entidad_id: id,
                    detalle: JSON.stringify({ libro: libro.titulo, cantidad: cantidadReportada, usuario: `${usuario.nombre} ${usuario.apellido}`, motivo: motivo || "No especificado", fecha })
                }
            );

            res.status(201).json({
                success: true,
                message: "Pérdida registrada correctamente",
                data: perdida
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerTodas(req, res, next) {
        try {
            const perdidas = await Perdida.obtenerTodas();
            res.status(200).json({
                success: true,
                data: perdidas
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
            const perdida = await Perdida.buscarPorId(id);

            if (!perdida) {
                return res.status(404).json({
                    success: false,
                    message: "Pérdida no encontrada"
                });
            }

            res.status(200).json({
                success: true,
                data: perdida
            });
        } catch (error) {
            next(error);
        }
    },

    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { usuario_id, libro_id, cantidad, fecha, motivo, estado } = req.body;

            const existente = await Perdida.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Pérdida no encontrada"
                });
            }

            const usuario = await Usuario.buscarPorId(usuario_id);
            if (!usuario) {
                return res.status(400).json({
                    success: false,
                    message: "El usuario especificado no existe"
                });
            }

            const libro = await Libro.buscarPorId(libro_id);
            if (!libro) {
                return res.status(400).json({
                    success: false,
                    message: "El libro especificado no existe"
                });
            }

            await Perdida.actualizar(id, usuario_id, libro_id, cantidad, fecha, motivo, estado);
            const perdida = await Perdida.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó la pérdida de "${libro.titulo}"`,
                { entidad: "perdida", entidad_id: id, detalle: detalleCambioDe(existente, perdida) }
            );

            res.status(200).json({
                success: true,
                message: "Pérdida actualizada correctamente",
                data: perdida
            });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = perdidaController;
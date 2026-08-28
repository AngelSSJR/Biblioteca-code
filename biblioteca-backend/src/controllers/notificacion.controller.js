const Notificacion = require("../models/notificacion.model");

const notificacionController = {
    async obtenerPorUsuario(req, res, next) {
        try {
            const { usuario_id } = req.params;
            const notificaciones = await Notificacion.obtenerPorUsuario(usuario_id);
            const noLeidas = await Notificacion.contarNoLeidas(usuario_id);

            res.status(200).json({
                success: true,
                data: notificaciones,
                noLeidas
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
            const notificacion = await Notificacion.buscarPorId(id);

            if (!notificacion) {
                return res.status(404).json({
                    success: false,
                    message: "Notificación no encontrada"
                });
            }

            res.status(200).json({
                success: true,
                data: notificacion
            });
        } catch (error) {
            next(error);
        }
    },

    async marcarLeida(req, res, next) {
        try {
            const { id } = req.params;

            const notificacion = await Notificacion.buscarPorId(id);
            if (!notificacion) {
                return res.status(404).json({
                    success: false,
                    message: "Notificación no encontrada"
                });
            }

            await Notificacion.marcarLeida(id);

            res.status(200).json({
                success: true,
                message: "Notificación marcada como leída"
            });
        } catch (error) {
            next(error);
        }
    },

    async marcarTodasLeidas(req, res, next) {
        try {
            const { usuario_id } = req.params;
            const cantidad = await Notificacion.marcarTodasLeidas(usuario_id);

            res.status(200).json({
                success: true,
                message: `${cantidad} notificación(es) marcada(s) como leída(s)`
            });
        } catch (error) {
            next(error);
        }
    },

    async crear(req, res, next) {
        try {
            const { tipo, mensaje, usuario_id } = req.body;

            const tiposValidos = ["PRESTAMO_VENCIDO", "NUEVO_PRESTAMO", "BAJA_DISPONIBILIDAD", "LIBRO_PERDIDO", "DEVOLUCION", "REGISTRO_NUEVO", "REGISTRO_ACTUALIZADO", "REGISTRO_ELIMINADO"];
            if (!tiposValidos.includes(tipo)) {
                return res.status(400).json({
                    success: false,
                    message: `Tipo inválido. Debe ser uno de: ${tiposValidos.join(", ")}`
                });
            }

            const id = await Notificacion.crear(tipo, mensaje, usuario_id);
            const notificacion = await Notificacion.buscarPorId(id);

            res.status(201).json({
                success: true,
                message: "Notificación creada correctamente",
                data: notificacion
            });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = notificacionController;
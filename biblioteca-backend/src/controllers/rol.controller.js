const Rol = require("../models/rol.model");
const { notificarAdministradores, detalleDe, detalleCambioDe } = require("../utils/notificador");

const rolController = {
    async crear(req, res, next) {
        try {
            const { nombre, descripcion, estado } = req.body;

            const existente = await Rol.buscarPorNombre(nombre);
            if (existente) {
                return res.status(409).json({
                    success: false,
                    message: "Ya existe un rol con ese nombre"
                });
            }

            const id = await Rol.crear(nombre, descripcion, estado);
            const rol = await Rol.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_NUEVO",
                `Se registró el rol "${rol.nombre}"`,
                { entidad: "rol", entidad_id: id, detalle: detalleDe(rol) }
            );

            res.status(201).json({
                success: true,
                message: "Rol registrado correctamente",
                data: rol
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerTodos(req, res, next) {
        try {
            const roles = await Rol.obtenerTodos();
            res.status(200).json({
                success: true,
                data: roles
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
            const rol = await Rol.buscarPorId(id);

            if (!rol) {
                return res.status(404).json({
                    success: false,
                    message: "Rol no encontrado"
                });
            }

            res.status(200).json({
                success: true,
                data: rol
            });
        } catch (error) {
            next(error);
        }
    },

    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { nombre, descripcion, estado } = req.body;

            const existente = await Rol.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Rol no encontrado"
                });
            }

            const duplicado = await Rol.buscarPorNombre(nombre);
            if (duplicado && duplicado.id !== parseInt(id)) {
                return res.status(409).json({
                    success: false,
                    message: "Ya existe otro rol con ese nombre"
                });
            }

            await Rol.actualizar(id, nombre, descripcion, estado);
            const rol = await Rol.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó el rol "${rol.nombre}"`,
                { entidad: "rol", entidad_id: id, detalle: detalleCambioDe(existente, rol) }
            );

            res.status(200).json({
                success: true,
                message: "Rol actualizado correctamente",
                data: rol
            });
        } catch (error) {
            next(error);
        }
    },

    async eliminar(req, res, next) {
        try {
            const { id } = req.params;

            const existente = await Rol.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Rol no encontrado"
                });
            }

            await Rol.eliminar(id);

            await notificarAdministradores(
                "REGISTRO_ELIMINADO",
                `Se eliminó el rol "${existente.nombre}"`,
                { entidad: "rol", entidad_id: id, detalle: detalleDe(existente) }
            );

            res.status(200).json({
                success: true,
                message: "Rol eliminado correctamente"
            });
        } catch (error) {
            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    success: false,
                    message: "No se puede eliminar el rol porque tiene usuarios asociados"
                });
            }
            next(error);
        }
    }
};

module.exports = rolController;
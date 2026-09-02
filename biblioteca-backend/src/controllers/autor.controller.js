const Autor = require("../models/autor.model");
const { notificarAdministradores, detalleDe, detalleCambioDe } = require("../utils/notificador");

const autorController = {
    async crear(req, res, next) {
        try {
            const { nombre, apellido, estado } = req.body;

            const existente = await Autor.buscarPorNombre(nombre, apellido);
            if (existente) {
                return res.status(409).json({
                    success: false,
                    message: "Ya existe un autor con ese nombre y apellido"
                });
            }

            const id = await Autor.crear(nombre, apellido, estado);
            const autor = await Autor.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_NUEVO",
                `Se registró el autor ${autor.nombre} ${autor.apellido}`,
                { entidad: "autor", entidad_id: id, detalle: detalleDe(autor) }
            );

            res.status(201).json({
                success: true,
                message: "Autor registrado correctamente",
                data: autor
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerTodos(req, res, next) {
        try {
            const autores = await Autor.obtenerTodos();
            res.status(200).json({
                success: true,
                data: autores
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
            const autor = await Autor.buscarPorId(id);

            if (!autor) {
                return res.status(404).json({
                    success: false,
                    message: "Autor no encontrado"
                });
            }

            res.status(200).json({
                success: true,
                data: autor
            });
        } catch (error) {
            next(error);
        }
    },

    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { nombre, apellido, estado } = req.body;

            const existente = await Autor.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Autor no encontrado"
                });
            }

            const duplicado = await Autor.buscarPorNombre(nombre, apellido);
            if (duplicado && duplicado.id !== parseInt(id)) {
                return res.status(409).json({
                    success: false,
                    message: "Ya existe otro autor con ese nombre y apellido"
                });
            }

            await Autor.actualizar(id, nombre, apellido, estado);
            const autor = await Autor.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó el autor ${autor.nombre} ${autor.apellido}`,
                { entidad: "autor", entidad_id: id, detalle: detalleCambioDe(existente, autor) }
            );

            res.status(200).json({
                success: true,
                message: "Autor actualizado correctamente",
                data: autor
            });
        } catch (error) {
            next(error);
        }
    },

    async eliminar(req, res, next) {
        try {
            const { id } = req.params;

            const existente = await Autor.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Autor no encontrado"
                });
            }

            await Autor.eliminar(id);

            await notificarAdministradores(
                "REGISTRO_ELIMINADO",
                `Se eliminó el autor ${existente.nombre} ${existente.apellido}`,
                { entidad: "autor", entidad_id: id, detalle: detalleDe(existente) }
            );

            res.status(200).json({
                success: true,
                message: "Autor eliminado correctamente"
            });
        } catch (error) {
            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    success: false,
                    message: "No se puede eliminar el autor porque tiene libros asociados"
                });
            }
            next(error);
        }
    }
};

module.exports = autorController;
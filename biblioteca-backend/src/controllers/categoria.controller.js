const Categoria = require("../models/categoria.model");
const { notificarAdministradores, detalleDe, detalleCambioDe } = require("../utils/notificador");

const categoriaController = {
    async crear(req, res, next) {
        try {
            const { nombre, descripcion, estado } = req.body;

            const existente = await Categoria.buscarPorNombre(nombre);
            if (existente) {
                return res.status(409).json({
                    success: false,
                    message: "Ya existe una categoría con ese nombre"
                });
            }

            const id = await Categoria.crear(nombre, descripcion, estado);
            const categoria = await Categoria.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_NUEVO",
                `Se registró la categoría "${categoria.nombre}"`,
                { entidad: "categoria", entidad_id: id, detalle: detalleDe(categoria) }
            );

            res.status(201).json({
                success: true,
                message: "Categoría registrada correctamente",
                data: categoria
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerTodos(req, res, next) {
        try {
            const categorias = await Categoria.obtenerTodos();
            res.status(200).json({
                success: true,
                data: categorias
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
            const categoria = await Categoria.buscarPorId(id);

            if (!categoria) {
                return res.status(404).json({
                    success: false,
                    message: "Categoría no encontrada"
                });
            }

            res.status(200).json({
                success: true,
                data: categoria
            });
        } catch (error) {
            next(error);
        }
    },

    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { nombre, descripcion, estado } = req.body;

            const existente = await Categoria.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Categoría no encontrada"
                });
            }

            const duplicado = await Categoria.buscarPorNombre(nombre);
            if (duplicado && duplicado.id !== parseInt(id)) {
                return res.status(409).json({
                    success: false,
                    message: "Ya existe otra categoría con ese nombre"
                });
            }

            await Categoria.actualizar(id, nombre, descripcion, estado);
            const categoria = await Categoria.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó la categoría "${categoria.nombre}"`,
                { entidad: "categoria", entidad_id: id, detalle: detalleCambioDe(existente, categoria) }
            );

            res.status(200).json({
                success: true,
                message: "Categoría actualizada correctamente",
                data: categoria
            });
        } catch (error) {
            next(error);
        }
    },

    async eliminar(req, res, next) {
        try {
            const { id } = req.params;

            const existente = await Categoria.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Categoría no encontrada"
                });
            }

            await Categoria.eliminar(id);

            await notificarAdministradores(
                "REGISTRO_ELIMINADO",
                `Se eliminó la categoría "${existente.nombre}"`,
                { entidad: "categoria", entidad_id: id, detalle: detalleDe(existente) }
            );

            res.status(200).json({
                success: true,
                message: "Categoría eliminada correctamente"
            });
        } catch (error) {
            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    success: false,
                    message: "No se puede eliminar la categoría porque tiene libros asociados"
                });
            }
            next(error);
        }
    }
};

module.exports = categoriaController;
const Libro = require("../models/libro.model");
const Autor = require("../models/autor.model");
const Categoria = require("../models/categoria.model");
const { notificarAdministradores, detalleDe } = require("../utils/notificador");

const libroController = {
    async crear(req, res, next) {
        try {
            const { titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado } = req.body;

            const autor = await Autor.buscarPorId(autor_id);
            if (!autor) {
                return res.status(400).json({
                    success: false,
                    message: "El autor especificado no existe"
                });
            }

            const categoria = await Categoria.buscarPorId(categoria_id);
            if (!categoria) {
                return res.status(400).json({
                    success: false,
                    message: "La categoría especificada no existe"
                });
            }

            if (isbn) {
                const isbnExistente = await Libro.buscarPorIsbn(isbn);
                if (isbnExistente) {
                    return res.status(409).json({
                        success: false,
                        message: "Ya existe un libro con ese ISBN"
                    });
                }
            }

            if (disponibles > cantidad) {
                return res.status(400).json({
                    success: false,
                    message: "La cantidad disponible no puede ser mayor a la cantidad total"
                });
            }

            if (cantidad_perdida > cantidad) {
                return res.status(400).json({
                    success: false,
                    message: "La cantidad perdida no puede ser mayor a la cantidad total"
                });
            }

            const id = await Libro.crear(titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado);
            const libro = await Libro.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_NUEVO",
                `Se registró el libro "${libro.titulo}"`,
                { entidad: "libro", entidad_id: id, detalle: detalleDe(libro) }
            );

            res.status(201).json({
                success: true,
                message: "Libro registrado correctamente",
                data: libro
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerTodos(req, res, next) {
        try {
            const { buscar } = req.query;
            let libros;

            if (buscar) {
                libros = await Libro.buscar(buscar);
            } else {
                libros = await Libro.obtenerTodos();
            }

            res.status(200).json({
                success: true,
                data: libros
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
            const libro = await Libro.buscarPorId(id);

            if (!libro) {
                return res.status(404).json({
                    success: false,
                    message: "Libro no encontrado"
                });
            }

            res.status(200).json({
                success: true,
                data: libro
            });
        } catch (error) {
            next(error);
        }
    },

    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado } = req.body;

            const existente = await Libro.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Libro no encontrado"
                });
            }

            const autor = await Autor.buscarPorId(autor_id);
            if (!autor) {
                return res.status(400).json({
                    success: false,
                    message: "El autor especificado no existe"
                });
            }

            const categoria = await Categoria.buscarPorId(categoria_id);
            if (!categoria) {
                return res.status(400).json({
                    success: false,
                    message: "La categoría especificada no existe"
                });
            }

            if (isbn) {
                const isbnDuplicado = await Libro.buscarPorIsbnExcluirId(isbn, id);
                if (isbnDuplicado) {
                    return res.status(409).json({
                        success: false,
                        message: "Ya existe otro libro con ese ISBN"
                    });
                }
            }

            if (disponibles > cantidad) {
                return res.status(400).json({
                    success: false,
                    message: "La cantidad disponible no puede ser mayor a la cantidad total"
                });
            }

            if (cantidad_perdida > cantidad) {
                return res.status(400).json({
                    success: false,
                    message: "La cantidad perdida no puede ser mayor a la cantidad total"
                });
            }

            const imagenFinal = imagen !== undefined ? imagen : existente.imagen;

            await Libro.actualizar(id, titulo, autor_id, categoria_id, imagenFinal, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado);
            const libro = await Libro.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó el libro "${libro.titulo}"`,
                { entidad: "libro", entidad_id: id, detalle: detalleDe(libro) }
            );

            res.status(200).json({
                success: true,
                message: "Libro actualizado correctamente",
                data: libro
            });
        } catch (error) {
            next(error);
        }
    },

    async eliminar(req, res, next) {
        try {
            const { id } = req.params;

            const existente = await Libro.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Libro no encontrado"
                });
            }

            if (existente.estado !== "Inactivo") {
                return res.status(400).json({
                    success: false,
                    message: "El libro debe estar en estado Inactivo para poder eliminarse"
                });
            }

            await Libro.eliminar(id);

            await notificarAdministradores(
                "REGISTRO_ELIMINADO",
                `Se eliminó el libro "${existente.titulo}"`,
                { entidad: "libro", entidad_id: id, detalle: detalleDe(existente) }
            );

            res.status(200).json({
                success: true,
                message: "Libro eliminado correctamente"
            });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = libroController;
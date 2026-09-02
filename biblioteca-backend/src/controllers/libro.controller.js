const Libro = require("../models/libro.model");
const Autor = require("../models/autor.model");
const Categoria = require("../models/categoria.model");
const { notificarAdministradores, detalleDe, detalleCambioDe } = require("../utils/notificador");

// =============================================
// libro.controller.js — LÓGICA DE NEGOCIO DE LIBROS
// =============================================
// Capa que valida y orquesta las operaciones de los libros.
// Patrón MVC: la ruta llega aquí, este valida reglas de negocio
// y delega el SQL al modelo (libro.model.js).
//
// Reglas de negocio típicas:
//   - El autor y la categoría deben existir en la BD
//   - El ISBN no puede repetirse
//   - disponibles no puede superar a cantidad
//   - cantidad_perdida no puede superar a cantidad
// Y genera notificaciones automáticas al crear/actualizar/eliminar.
// =============================================

const libroController = {
    // POST /api/libros — crear un libro (con portada en base64)
    async crear(req, res, next) {
        try {
            // Extraer del body todos los datos del libro
            const { titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado } = req.body;

            // Validación 1: el autor debe existir
            const autor = await Autor.buscarPorId(autor_id);
            if (!autor) {
                return res.status(400).json({
                    success: false,
                    message: "El autor especificado no existe"
                });
            }

            // Validación 2: la categoría debe existir
            const categoria = await Categoria.buscarPorId(categoria_id);
            if (!categoria) {
                return res.status(400).json({
                    success: false,
                    message: "La categoría especificada no existe"
                });
            }

            // Validación 3: el ISBN no debe repetirse
            if (isbn) {
                const isbnExistente = await Libro.buscarPorIsbn(isbn);
                if (isbnExistente) {
                    return res.status(409).json({
                        success: false,
                        message: "Ya existe un libro con ese ISBN"
                    });
                }
            }

            // Validación 4: disponibles <= cantidad total
            if (disponibles > cantidad) {
                return res.status(400).json({
                    success: false,
                    message: "La cantidad disponible no puede ser mayor a la cantidad total"
                });
            }

            // Validación 5: perdidos <= cantidad total
            if (cantidad_perdida > cantidad) {
                return res.status(400).json({
                    success: false,
                    message: "La cantidad perdida no puede ser mayor a la cantidad total"
                });
            }

            // Crear el libro (el modelo hace el INSERT) y obtener su id
            const id = await Libro.crear(titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado);
            const libro = await Libro.buscarPorId(id);

            // Notificación automática: "Se registró el libro X"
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

    // GET /api/libros — listar libros (opcional: ?buscar=texto)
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

    // GET /api/libros/:id — obtener un libro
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

    // PUT /api/libros/:id — actualizar un libro
    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { titulo, autor_id, categoria_id, imagen, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado } = req.body;

            // Verificar que el libro exista
            const existente = await Libro.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Libro no encontrado"
                });
            }

            // Validaciones (igual que en crear: autor, categoría, ISBN, cantidades)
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

            // ISBN único, pero excluyendo el propio libro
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

            // IMPORTANTE — preservar la portada:
            // Si el frontend NO envía el campo imagen (undefined), usamos
            // la imagen que ya tenía el libro. Así un PUT sin imagen no
            // borra la portada por accidente. (Bug corregido)
            const imagenFinal = imagen !== undefined ? imagen : existente.imagen;

            await Libro.actualizar(id, titulo, autor_id, categoria_id, imagenFinal, cantidad, disponibles, cantidad_perdida, fecha_publicacion, anio_publicacion, isbn, idioma, estado);
            const libro = await Libro.buscarPorId(id);

            // Notificación automática de actualización.
            // Se envía la DIFERENCIA (anterior → nuevo) para que el frontend
            // pueda resaltar exactamente qué campos cambiaron.
            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó el libro "${libro.titulo}"`,
                { entidad: "libro", entidad_id: id, detalle: detalleCambioDe(existente, libro) }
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

    // DELETE /api/libros/:id — ELIMINACIÓN LÓGICA (soft delete)
    // Solo se permite si el libro está en estado "Inactivo".
    // El modelo NO borra la fila: marca eliminado = 1 (conserva el historial).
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

            // Regla de negocio: para eliminar hay que estar "Inactivo"
            if (existente.estado !== "Inactivo") {
                return res.status(400).json({
                    success: false,
                    message: "El libro debe estar en estado Inactivo para poder eliminarse"
                });
            }

            // Eliminación lógica (marca eliminado = 1)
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
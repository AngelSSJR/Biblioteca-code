const express = require("express");
const router = express.Router();
const libroController = require("../controllers/libro.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const libroValidation = [
    { name: "titulo", type: "string", required: true, minLength: 1, maxLength: 255 },
    { name: "autor_id", type: "number", required: true },
    { name: "categoria_id", type: "number", required: true },
    { name: "imagen", type: "string", required: false, maxLength: 500 },
    { name: "cantidad", type: "number", required: true },
    { name: "disponibles", type: "number", required: true },
    { name: "cantidad_perdida", type: "number", required: false },
    { name: "fecha_publicacion", type: "string", required: false },
    { name: "anio_publicacion", type: "number", required: false },
    { name: "isbn", type: "string", required: false, maxLength: 20 },
    { name: "idioma", type: "string", required: false, maxLength: 50 },
    { name: "estado", type: "string", required: false, enum: ["Disponible", "No disponible", "Inactivo"] }
];

/**
 * @swagger
 * /api/libros:
 *   post:
 *     tags: [Libros]
 *     summary: Crear un nuevo libro
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [titulo, autor_id, categoria_id, cantidad, disponibles]
 *             properties:
 *               titulo:
 *                 type: string
 *               autor_id:
 *                 type: integer
 *               categoria_id:
 *                 type: integer
 *               imagen:
 *                 type: string
 *               cantidad:
 *                 type: integer
 *               disponibles:
 *                 type: integer
 *               isbn:
 *                 type: string
 *               idioma:
 *                 type: string
 *               estado:
 *                 type: string
 *     responses:
 *       201:
 *         description: Libro registrado correctamente
 *       400:
 *         description: Validación fallida
 *       409:
 *         description: ISBN duplicado
 */
router.post("/", validationMiddleware(libroValidation), libroController.crear);

/**
 * @swagger
 * /api/libros:
 *   get:
 *     tags: [Libros]
 *     summary: Obtener todos los libros con búsqueda
 *     parameters:
 *       - in: query
 *         name: buscar
 *         schema:
 *           type: string
 *         description: Término de búsqueda (título, autor, ISBN)
 *     responses:
 *       200:
 *         description: Lista de libros
 */
router.get("/", libroController.obtenerTodos);

/**
 * @swagger
 * /api/libros/{id}:
 *   get:
 *     tags: [Libros]
 *     summary: Obtener un libro por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Libro encontrado con autor y categoría
 *       404:
 *         description: Libro no encontrado
 */
router.get("/:id", libroController.obtenerPorId);

/**
 * @swagger
 * /api/libros/{id}:
 *   put:
 *     tags: [Libros]
 *     summary: Actualizar un libro
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [titulo, autor_id, categoria_id, cantidad, disponibles]
 *             properties:
 *               titulo:
 *                 type: string
 *               autor_id:
 *                 type: integer
 *               categoria_id:
 *                 type: integer
 *               cantidad:
 *                 type: integer
 *               disponibles:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Libro actualizado correctamente
 *       404:
 *         description: Libro no encontrado
 */
router.put("/:id", validationMiddleware(libroValidation), libroController.actualizar);

/**
 * @swagger
 * /api/libros/{id}:
 *   delete:
 *     tags: [Libros]
 *     summary: Eliminar un libro
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Libro eliminado correctamente
 *       404:
 *         description: Libro no encontrado
 *       409:
 *         description: No se puede eliminar porque tiene préstamos asociados
 */
router.delete("/:id", libroController.eliminar);

module.exports = router;
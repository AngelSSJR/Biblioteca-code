const express = require("express");
const router = express.Router();
const categoriaController = require("../controllers/categoria.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const categoriaValidation = [
    { name: "nombre", type: "string", required: true, minLength: 2, maxLength: 100 },
    { name: "descripcion", type: "string", required: true, minLength: 5, maxLength: 500 },
    { name: "estado", type: "string", required: false, enum: ["Activo", "Inactivo"] }
];

/**
 * @swagger
 * /api/categorias:
 *   post:
 *     tags: [Categorias]
 *     summary: Crear una nueva categoría
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre, descripcion]
 *             properties:
 *               nombre:
 *                 type: string
 *               descripcion:
 *                 type: string
 *               estado:
 *                 type: string
 *     responses:
 *       201:
 *         description: Categoría registrada correctamente
 *       409:
 *         description: Ya existe una categoría con ese nombre
 */
router.post("/", validationMiddleware(categoriaValidation), categoriaController.crear);

/**
 * @swagger
 * /api/categorias:
 *   get:
 *     tags: [Categorias]
 *     summary: Obtener todas las categorías
 *     responses:
 *       200:
 *         description: Lista de categorías
 */
router.get("/", categoriaController.obtenerTodos);

/**
 * @swagger
 * /api/categorias/{id}:
 *   get:
 *     tags: [Categorias]
 *     summary: Obtener una categoría por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Categoría encontrada
 *       404:
 *         description: Categoría no encontrada
 */
router.get("/:id", categoriaController.obtenerPorId);

/**
 * @swagger
 * /api/categorias/{id}:
 *   put:
 *     tags: [Categorias]
 *     summary: Actualizar una categoría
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
 *             required: [nombre, descripcion]
 *             properties:
 *               nombre:
 *                 type: string
 *               descripcion:
 *                 type: string
 *               estado:
 *                 type: string
 *     responses:
 *       200:
 *         description: Categoría actualizada correctamente
 *       404:
 *         description: Categoría no encontrada
 */
router.put("/:id", validationMiddleware(categoriaValidation), categoriaController.actualizar);

/**
 * @swagger
 * /api/categorias/{id}:
 *   delete:
 *     tags: [Categorias]
 *     summary: Eliminar una categoría
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Categoría eliminada correctamente
 *       404:
 *         description: Categoría no encontrada
 *       409:
 *         description: No se puede eliminar porque tiene libros asociados
 */
router.delete("/:id", categoriaController.eliminar);

module.exports = router;
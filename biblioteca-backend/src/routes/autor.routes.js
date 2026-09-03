const express = require("express");
const router = express.Router();
const autorController = require("../controllers/autor.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const autorValidation = [
    { name: "nombre", type: "string", required: true, minLength: 2, maxLength: 100, pattern: /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/ },
    { name: "apellido", type: "string", required: true, minLength: 2, maxLength: 100, pattern: /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/ },
    { name: "estado", type: "string", required: false, enum: ["Activo", "Inactivo"] }
];

/**
 * @swagger
 * /api/autores:
 *   post:
 *     tags: [Autores]
 *     summary: Crear un nuevo autor
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre, apellido]
 *             properties:
 *               nombre:
 *                 type: string
 *               apellido:
 *                 type: string
 *               estado:
 *                 type: string
 *     responses:
 *       201:
 *         description: Autor registrado correctamente
 *       409:
 *         description: Ya existe un autor con ese nombre
 */
router.post("/", validationMiddleware(autorValidation), autorController.crear);

/**
 * @swagger
 * /api/autores:
 *   get:
 *     tags: [Autores]
 *     summary: Obtener todos los autores
 *     responses:
 *       200:
 *         description: Lista de autores
 */
router.get("/", autorController.obtenerTodos);

/**
 * @swagger
 * /api/autores/{id}:
 *   get:
 *     tags: [Autores]
 *     summary: Obtener un autor por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Autor encontrado
 *       404:
 *         description: Autor no encontrado
 */
router.get("/:id", autorController.obtenerPorId);

/**
 * @swagger
 * /api/autores/{id}:
 *   put:
 *     tags: [Autores]
 *     summary: Actualizar un autor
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
 *             required: [nombre, apellido]
 *             properties:
 *               nombre:
 *                 type: string
 *               apellido:
 *                 type: string
 *               estado:
 *                 type: string
 *     responses:
 *       200:
 *         description: Autor actualizado correctamente
 *       404:
 *         description: Autor no encontrado
 */
router.put("/:id", validationMiddleware(autorValidation), autorController.actualizar);

/**
 * @swagger
 * /api/autores/{id}:
 *   delete:
 *     tags: [Autores]
 *     summary: Eliminar un autor
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Autor eliminado correctamente
 *       404:
 *         description: Autor no encontrado
 *       409:
 *         description: No se puede eliminar porque tiene libros asociados
 */
router.delete("/:id", autorController.eliminar);

module.exports = router;
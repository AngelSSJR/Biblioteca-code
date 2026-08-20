const express = require("express");
const router = express.Router();
const rolController = require("../controllers/rol.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const rolValidation = [
    { name: "nombre", type: "string", required: true, minLength: 2, maxLength: 50 },
    { name: "descripcion", type: "string", required: true, minLength: 5, maxLength: 500 },
    { name: "estado", type: "string", required: false, enum: ["Activo", "Inactivo"] }
];

/**
 * @swagger
 * /api/roles:
 *   post:
 *     tags: [Roles]
 *     summary: Crear un nuevo rol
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
 *                 enum: [Activo, Inactivo]
 *     responses:
 *       201:
 *         description: Rol registrado correctamente
 *       409:
 *         description: Ya existe un rol con ese nombre
 */
router.post("/", validationMiddleware(rolValidation), rolController.crear);

/**
 * @swagger
 * /api/roles:
 *   get:
 *     tags: [Roles]
 *     summary: Obtener todos los roles
 *     responses:
 *       200:
 *         description: Lista de roles
 */
router.get("/", rolController.obtenerTodos);

/**
 * @swagger
 * /api/roles/{id}:
 *   get:
 *     tags: [Roles]
 *     summary: Obtener un rol por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Rol encontrado
 *       404:
 *         description: Rol no encontrado
 */
router.get("/:id", rolController.obtenerPorId);

/**
 * @swagger
 * /api/roles/{id}:
 *   put:
 *     tags: [Roles]
 *     summary: Actualizar un rol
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
 *         description: Rol actualizado correctamente
 *       404:
 *         description: Rol no encontrado
 */
router.put("/:id", validationMiddleware(rolValidation), rolController.actualizar);

/**
 * @swagger
 * /api/roles/{id}:
 *   delete:
 *     tags: [Roles]
 *     summary: Eliminar un rol
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Rol eliminado correctamente
 *       404:
 *         description: Rol no encontrado
 *       409:
 *         description: No se puede eliminar porque tiene usuarios asociados
 */
router.delete("/:id", rolController.eliminar);

module.exports = router;
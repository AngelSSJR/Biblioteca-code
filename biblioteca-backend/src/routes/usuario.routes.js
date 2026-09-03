const express = require("express");
const router = express.Router();
const usuarioController = require("../controllers/usuarios.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const LETTERS_ONLY = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const usuarioValidation = [
    { name: "nombre", type: "string", required: true, minLength: 2, maxLength: 100, pattern: LETTERS_ONLY },
    { name: "apellido", type: "string", required: true, minLength: 2, maxLength: 100, pattern: LETTERS_ONLY },
    { name: "fecha_nacimiento", type: "string", required: false, pattern: DATE_ONLY },
    { name: "tipo_documento", type: "string", required: true, maxLength: 30 },
    { name: "documento", type: "string", required: true, minLength: 5, maxLength: 20 },
    { name: "correo", type: "email", required: true, maxLength: 150 },
    { name: "telefono", type: "string", required: true, minLength: 7, maxLength: 20 },
    { name: "contrasena", type: "string", required: true, minLength: 6, maxLength: 255 },
    { name: "rol_id", type: "number", required: true },
    { name: "estado", type: "string", required: false, enum: ["Activo", "Inactivo"] }
];

const usuarioUpdateValidation = [
    { name: "nombre", type: "string", required: true, minLength: 2, maxLength: 100, pattern: LETTERS_ONLY },
    { name: "apellido", type: "string", required: true, minLength: 2, maxLength: 100, pattern: LETTERS_ONLY },
    { name: "fecha_nacimiento", type: "string", required: false, pattern: DATE_ONLY },
    { name: "tipo_documento", type: "string", required: false, maxLength: 30 },
    { name: "documento", type: "string", required: false, minLength: 5, maxLength: 20 },
    { name: "correo", type: "email", required: true, maxLength: 150 },
    { name: "telefono", type: "string", required: true, minLength: 7, maxLength: 20 },
    { name: "contrasena", type: "string", required: false, minLength: 6, maxLength: 255 },
    { name: "rol_id", type: "number", required: true },
    { name: "estado", type: "string", required: false, enum: ["Activo", "Inactivo"] }
];

/**
 * @swagger
 * /api/usuarios:
 *   post:
 *     tags: [Usuarios]
 *     summary: Crear un nuevo usuario
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre, apellido, correo, telefono, contrasena, rol_id]
 *             properties:
 *               nombre:
 *                 type: string
 *               apellido:
 *                 type: string
 *               correo:
 *                 type: string
 *                 format: email
 *               telefono:
 *                 type: string
 *               contrasena:
 *                 type: string
 *               rol_id:
 *                 type: integer
 *               estado:
 *                 type: string
 *     responses:
 *       201:
 *         description: Usuario registrado correctamente
 *       409:
 *         description: Ya existe un usuario con ese correo
 */
router.post("/", validationMiddleware(usuarioValidation), usuarioController.crear);

/**
 * @swagger
 * /api/usuarios:
 *   get:
 *     tags: [Usuarios]
 *     summary: Obtener todos los usuarios
 *     responses:
 *       200:
 *         description: Lista de usuarios (sin contraseñas)
 */
router.get("/", usuarioController.obtenerTodos);

/**
 * @swagger
 * /api/usuarios/{id}:
 *   get:
 *     tags: [Usuarios]
 *     summary: Obtener un usuario por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Usuario encontrado
 *       404:
 *         description: Usuario no encontrado
 */
router.get("/:id", usuarioController.obtenerPorId);

/**
 * @swagger
 * /api/usuarios/{id}:
 *   put:
 *     tags: [Usuarios]
 *     summary: Actualizar un usuario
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
 *             required: [nombre, apellido, correo, telefono, rol_id]
 *             properties:
 *               nombre:
 *                 type: string
 *               apellido:
 *                 type: string
 *               correo:
 *                 type: string
 *               telefono:
 *                 type: string
 *               contrasena:
 *                 type: string
 *               rol_id:
 *                 type: integer
 *               estado:
 *                 type: string
 *     responses:
 *       200:
 *         description: Usuario actualizado correctamente
 *       404:
 *         description: Usuario no encontrado
 */
router.put("/:id", validationMiddleware(usuarioUpdateValidation), usuarioController.actualizar);

/**
 * @swagger
 * /api/usuarios/{id}:
 *   delete:
 *     tags: [Usuarios]
 *     summary: Eliminar un usuario
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Usuario eliminado correctamente
 *       404:
 *         description: Usuario no encontrado
 *       409:
 *         description: No se puede eliminar porque tiene registros asociados
 */
router.delete("/:id", usuarioController.eliminar);

module.exports = router;
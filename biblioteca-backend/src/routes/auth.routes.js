const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { authMiddleware } = require("../middlewares/auth.middleware");

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Iniciar sesión
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [correo, contrasena]
 *             properties:
 *               correo:
 *                 type: string
 *                 format: email
 *               contrasena:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login exitoso
 *       400:
 *         description: Campos obligatorios faltantes
 *       401:
 *         description: Credenciales incorrectas
 *       403:
 *         description: Cuenta desactivada
 */
router.post("/login", authController.login);

/**
 * @swagger
 * /api/auth/perfil:
 *   get:
 *     tags: [Auth]
 *     summary: Obtener perfil del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil del usuario
 *       401:
 *         description: No autenticado
 */
router.get("/perfil", authMiddleware, authController.perfil);

/**
 * @swagger
 * /api/auth/perfil:
 *   put:
 *     tags: [Auth]
 *     summary: Actualizar perfil del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre, apellido, correo]
 *             properties:
 *               nombre:
 *                 type: string
 *               apellido:
 *                 type: string
 *               documento:
 *                 type: string
 *               correo:
 *                 type: string
 *               telefono:
 *                 type: string
 *               direccion:
 *                 type: string
 *     responses:
 *       200:
 *         description: Perfil actualizado
 *       400:
 *         description: Campos obligatorios faltantes o correo duplicado
 */
router.put("/perfil", authMiddleware, authController.actualizarPerfil);

/**
 * @swagger
 * /api/auth/password:
 *   put:
 *     tags: [Auth]
 *     summary: Cambiar contraseña del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [contrasenaActual, contrasenaNueva]
 *             properties:
 *               contrasenaActual:
 *                 type: string
 *               contrasenaNueva:
 *                 type: string
 *     responses:
 *       200:
 *         description: Contraseña actualizada
 *       400:
 *         description: Campos obligatorios faltantes
 *       401:
 *         description: Contraseña actual incorrecta
 */
router.put("/password", authMiddleware, authController.cambiarPassword);

/**
 * @swagger
 * /api/auth/foto:
 *   put:
 *     tags: [Auth]
 *     summary: Actualizar foto de perfil (base64)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [foto]
 *             properties:
 *               foto:
 *                 type: string
 *                 description: Imagen en base64
 *     responses:
 *       200:
 *         description: Foto actualizada
 */
router.put("/foto", authMiddleware, authController.actualizarFoto);

/**
 * @swagger
 * /api/auth/foto:
 *   delete:
 *     tags: [Auth]
 *     summary: Eliminar foto de perfil
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Foto eliminada
 */
router.delete("/foto", authMiddleware, authController.eliminarFoto);

module.exports = router;
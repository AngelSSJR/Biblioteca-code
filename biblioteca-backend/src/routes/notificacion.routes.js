const express = require("express");
const router = express.Router();
const notificacionController = require("../controllers/notificacion.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const notificacionValidation = [
    { name: "tipo", type: "string", required: true },
    { name: "mensaje", type: "string", required: true, minLength: 1, maxLength: 500 },
    { name: "usuario_id", type: "number", required: true }
];

/**
 * @swagger
 * /api/notificaciones:
 *   post:
 *     tags: [Notificaciones]
 *     summary: Crear una notificación
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tipo, mensaje, usuario_id]
 *             properties:
 *               tipo:
 *                 type: string
 *                 enum: [PRESTAMO_VENCIDO, NUEVO_PRESTAMO, BAJA_DISPONIBILIDAD, LIBRO_PERDIDO, DEVOLUCION]
 *               mensaje:
 *                 type: string
 *               usuario_id:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Notificación creada correctamente
 *       400:
 *         description: Tipo inválido o validación fallida
 */
router.post("/", validationMiddleware(notificacionValidation), notificacionController.crear);

/**
 * @swagger
 * /api/notificaciones/usuario/{usuario_id}:
 *   get:
 *     tags: [Notificaciones]
 *     summary: Obtener notificaciones de un usuario
 *     parameters:
 *       - in: path
 *         name: usuario_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de notificaciones con contador de no leídas
 */
router.get("/usuario/:usuario_id", notificacionController.obtenerPorUsuario);

/**
 * @swagger
 * /api/notificaciones/{id}:
 *   get:
 *     tags: [Notificaciones]
 *     summary: Obtener una notificación por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Notificación encontrada
 *       404:
 *         description: Notificación no encontrada
 */
router.get("/:id", notificacionController.obtenerPorId);

/**
 * @swagger
 * /api/notificaciones/{id}/leida:
 *   put:
 *     tags: [Notificaciones]
 *     summary: Marcar una notificación como leída
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Notificación marcada como leída
 *       404:
 *         description: Notificación no encontrada
 */
router.put("/:id/leida", notificacionController.marcarLeida);

/**
 * @swagger
 * /api/notificaciones/usuario/{usuario_id}/marcar-todas-leidas:
 *   put:
 *     tags: [Notificaciones]
 *     summary: Marcar todas las notificaciones de un usuario como leídas
 *     parameters:
 *       - in: path
 *         name: usuario_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Notificaciones marcadas como leídas
 */
router.put("/usuario/:usuario_id/marcar-todas-leidas", notificacionController.marcarTodasLeidas);

module.exports = router;
const express = require("express");
const router = express.Router();
const perdidaController = require("../controllers/perdida.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const perdidaValidation = [
    { name: "usuario_id", type: "number", required: true },
    { name: "libro_id", type: "number", required: true },
    { name: "cantidad", type: "number", required: false },
    { name: "fecha", type: "string", required: true, pattern: /^\d{4}-\d{2}-\d{2}$/ },
    { name: "motivo", type: "string", required: true, minLength: 5, maxLength: 500 },
    { name: "estado", type: "string", required: false, enum: ["Reportada", "Resuelta"] }
];

/**
 * @swagger
 * /api/perdidas:
 *   post:
 *     tags: [Perdidas]
 *     summary: Registrar una pérdida
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [usuario_id, libro_id, fecha, motivo]
 *             properties:
 *               usuario_id:
 *                 type: integer
 *               libro_id:
 *                 type: integer
 *               cantidad:
 *                 type: integer
 *               fecha:
 *                 type: string
 *                 format: date
 *               motivo:
 *                 type: string
 *               estado:
 *                 type: string
 *     responses:
 *       201:
 *         description: Pérdida registrada correctamente
 *       400:
 *         description: Disponibilidad insuficiente o validación fallida
 */
router.post("/", validationMiddleware(perdidaValidation), perdidaController.crear);

/**
 * @swagger
 * /api/perdidas:
 *   get:
 *     tags: [Perdidas]
 *     summary: Obtener todas las pérdidas
 *     responses:
 *       200:
 *         description: Lista de pérdidas
 */
router.get("/", perdidaController.obtenerTodas);

/**
 * @swagger
 * /api/perdidas/{id}:
 *   get:
 *     tags: [Perdidas]
 *     summary: Obtener una pérdida por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Pérdida encontrada
 *       404:
 *         description: Pérdida no encontrada
 */
router.get("/:id", perdidaController.obtenerPorId);

/**
 * @swagger
 * /api/perdidas/{id}:
 *   put:
 *     tags: [Perdidas]
 *     summary: Actualizar una pérdida (reportar/resolver)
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
 *             required: [usuario_id, libro_id, fecha, motivo]
 *             properties:
 *               usuario_id:
 *                 type: integer
 *               libro_id:
 *                 type: integer
 *               cantidad:
 *                 type: integer
 *               fecha:
 *                 type: string
 *               motivo:
 *                 type: string
 *               estado:
 *                 type: string
 *                 enum: [Reportada, Resuelta]
 *     responses:
 *       200:
 *         description: Pérdida actualizada correctamente
 *       404:
 *         description: Pérdida no encontrada
 */
router.put("/:id", validationMiddleware(perdidaValidation), perdidaController.actualizar);

module.exports = router;
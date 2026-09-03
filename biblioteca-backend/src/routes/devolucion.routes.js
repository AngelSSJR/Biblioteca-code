const express = require("express");
const router = express.Router();
const devolucionController = require("../controllers/devolucion.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const devolucionValidation = [
    { name: "prestamo_id", type: "number", required: true },
    { name: "libro_id", type: "number", required: true },
    { name: "cantidad", type: "number", required: false },
    { name: "fecha_real_devolucion", type: "string", required: true, pattern: /^\d{4}-\d{2}-\d{2}$/ }
];

/**
 * @swagger
 * /api/devoluciones:
 *   post:
 *     tags: [Devoluciones]
 *     summary: Registrar una devolución
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [prestamo_id, libro_id, fecha_real_devolucion]
 *             properties:
 *               prestamo_id:
 *                 type: integer
 *               libro_id:
 *                 type: integer
 *               cantidad:
 *                 type: integer
 *               fecha_real_devolucion:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Devolución registrada correctamente
 *       400:
 *         description: Préstamo ya devuelto o cantidad inválida
 *       404:
 *         description: Préstamo no encontrado
 */
router.post("/", validationMiddleware(devolucionValidation), devolucionController.crear);

/**
 * @swagger
 * /api/devoluciones:
 *   get:
 *     tags: [Devoluciones]
 *     summary: Obtener todas las devoluciones
 *     responses:
 *       200:
 *         description: Lista de devoluciones
 */
router.get("/", devolucionController.obtenerTodas);

/**
 * @swagger
 * /api/devoluciones/{id}:
 *   get:
 *     tags: [Devoluciones]
 *     summary: Obtener una devolución por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Devolución encontrada
 *       404:
 *         description: Devolución no encontrada
 */
router.get("/:id", devolucionController.obtenerPorId);

module.exports = router;
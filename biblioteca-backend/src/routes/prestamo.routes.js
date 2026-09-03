const express = require("express");
const router = express.Router();
const prestamoController = require("../controllers/prestamo.controller");
const validationMiddleware = require("../middlewares/validation.middleware");

const prestamoValidation = [
    { name: "usuario_id", type: "number", required: true },
    { name: "registrado_por", type: "string", required: true, minLength: 1, maxLength: 150 },
    { name: "fecha_prestamo", type: "string", required: true, pattern: /^\d{4}-\d{2}-\d{2}$/ },
    { name: "fecha_devolucion", type: "string", required: true, pattern: /^\d{4}-\d{2}-\d{2}$/ },
    { name: "estado", type: "string", required: false, enum: ["Prestado", "Devuelto", "Vencido", "Cancelado"] }
];

/**
 * @swagger
 * /api/prestamos:
 *   post:
 *     tags: [Prestamos]
 *     summary: Crear un nuevo préstamo
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [usuario_id, registrado_por, fecha_prestamo, fecha_devolucion, libros]
 *             properties:
 *               usuario_id:
 *                 type: integer
 *               registrado_por:
 *                 type: string
 *               fecha_prestamo:
 *                 type: string
 *                 format: date
 *               fecha_devolucion:
 *                 type: string
 *                 format: date
 *               libros:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     libro_id:
 *                       type: integer
 *                     cantidad:
 *                       type: integer
 *     responses:
 *       201:
 *         description: Préstamo registrado correctamente
 *       400:
 *         description: Validación fallida o disponibilidad insuficiente
 */
router.post("/", validationMiddleware(prestamoValidation), prestamoController.crear);

/**
 * @swagger
 * /api/prestamos:
 *   get:
 *     tags: [Prestamos]
 *     summary: Obtener todos los préstamos con filtros
 *     parameters:
 *       - in: query
 *         name: estado
 *         schema:
 *           type: string
 *           enum: [Prestado, Devuelto, Vencido, Cancelado]
 *         description: Filtrar por estado
 *       - in: query
 *         name: fechaInicio
 *         schema:
 *           type: string
 *           format: date
 *         description: Fecha inicio del rango
 *       - in: query
 *         name: fechaFin
 *         schema:
 *           type: string
 *           format: date
 *         description: Fecha fin del rango
 *     responses:
 *       200:
 *         description: Lista de préstamos
 */
router.get("/", prestamoController.obtenerTodos);

/**
 * @swagger
 * /api/prestamos/{id}:
 *   get:
 *     tags: [Prestamos]
 *     summary: Obtener un préstamo por ID con sus libros
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Préstamo encontrado con detalles de libros
 *       404:
 *         description: Préstamo no encontrado
 */
router.get("/:id", prestamoController.obtenerPorId);

/**
 * @swagger
 * /api/prestamos/{id}:
 *   put:
 *     tags: [Prestamos]
 *     summary: Actualizar un préstamo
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
 *             required: [usuario_id, registrado_por, fecha_prestamo, fecha_devolucion]
 *             properties:
 *               usuario_id:
 *                 type: integer
 *               registrado_por:
 *                 type: string
 *               fecha_prestamo:
 *                 type: string
 *               fecha_devolucion:
 *                 type: string
 *               estado:
 *                 type: string
 *     responses:
 *       200:
 *         description: Préstamo actualizado correctamente
 *       404:
 *         description: Préstamo no encontrado
 */
router.put("/:id", validationMiddleware(prestamoValidation), prestamoController.actualizar);

/**
 * @swagger
 * /api/prestamos/{id}:
 *   delete:
 *     tags: [Prestamos]
 *     summary: Eliminar un préstamo (devuelve cantidades)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Préstamo eliminado correctamente
 *       404:
 *         description: Préstamo no encontrado
 */
router.delete("/:id", prestamoController.eliminar);

module.exports = router;
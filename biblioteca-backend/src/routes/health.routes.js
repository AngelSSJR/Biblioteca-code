const express = require("express");
const router = express.Router();

/**
 * @swagger
 * /api/health:
 *   get:
 *     tags: [Health]
 *     summary: Verificar estado de la API
 *     responses:
 *       200:
 *         description: API funcionando correctamente
 */
router.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "API Biblioteca El Ferry funcionando correctamente"
    });
});

module.exports = router;
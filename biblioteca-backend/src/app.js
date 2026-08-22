require("dotenv").config();
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const rolRoutes = require("./routes/rol.routes");
const usuarioRoutes = require("./routes/usuario.routes");
const autorRoutes = require("./routes/autor.routes");
const categoriaRoutes = require("./routes/categoria.routes");
const libroRoutes = require("./routes/libro.routes");
const prestamoRoutes = require("./routes/prestamo.routes");
const devolucionRoutes = require("./routes/devolucion.routes");
const perdidaRoutes = require("./routes/perdida.routes");
const notificacionRoutes = require("./routes/notificacion.routes");
const errorMiddleware = require("./middlewares/error.middleware");

const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true
}));

app.use(express.json({ limit: "10mb" }));

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "API Biblioteca El Ferry"
}));

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/roles", rolRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/autores", autorRoutes);
app.use("/api/categorias", categoriaRoutes);
app.use("/api/libros", libroRoutes);
app.use("/api/prestamos", prestamoRoutes);
app.use("/api/devoluciones", devolucionRoutes);
app.use("/api/perdidas", perdidaRoutes);
app.use("/api/notificaciones", notificacionRoutes);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Ruta no encontrada"
    });
});

app.use(errorMiddleware);

module.exports = app;
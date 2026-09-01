// =============================================
// app.js — PUNTO DE ENTRADA DEL SERVIDOR EXPRESS
// =============================================
//
// Este archivo monta la aplicación HTTP completa. Express es un
// framework minimalista de Node.js para crear servidores web y APIs.
//
// FLUJO DE UNA PETICIÓN (para explicar en la exposición):
//   1. El cliente (React) envía una petición HTTP (GET, POST, PUT, DELETE)
//   2. CORS verifica que el origen esté permitido
//   3. express.json() parsea el body (los datos enviados en JSON)
//   4. Las rutas dirigen la petición al controlador correspondiente
//   5. El controlador ejecuta la lógica, consulta el modelo (SQL)
//   6. El modelo retorna datos a través del pool de conexiones MySQL
//   7. El controlador responde con JSON al cliente
//
// RUTAS MONTADAS:
//   /api/health       → verificar si el servidor está vivo
//   /api/auth         → login, perfil, cambiar contraseña
//   /api/roles        → CRUD de roles (Admin, Bibliotecario, etc.)
//   /api/usuarios     → CRUD de usuarios
//   /api/autores      → CRUD de autores
//   /api/categorias   → CRUD de categorías
//   /api/libros       → CRUD de libros (incluye portadas en base64)
//   /api/prestamos    → CRUD de préstamos (con tabla intermedia prestamo_libros)
//   /api/devoluciones → CRUD de devoluciones
//   /api/perdidas     → CRUD de pérdidas
//   /api/notificaciones → lectura y marcar como leídas
//
// MIDDLEWARES (se ejecutan en orden):
//   1. CORS → solo permite el frontend en http://localhost:5173
//   2. express.json({ limit: "10mb" }) → parsea JSON con límite 10 MB
//      (necesario para subir imágenes de libros en base64)
//   3. Swagger UI → documentación interactiva en /api-docs
//   4. 404 → ruta no encontrada
//   5. errorMiddleware → captura errores y responde JSON
// =============================================

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

// Importación de todas las rutas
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

// CORS: Cross-Origin Resource Sharing
// Sin esto, el navegador bloquearía las peticiones del frontend al backend
// porque corren en puertos diferentes (5173 vs 3000)
app.use(cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true
}));

// Límite de 10 MB para el body de las peticiones
// Las imágenes de libros se guardan como base64 (texto) directamente en el JSON
// una imagen de 10 MB en base64 pesa ~13 MB, por eso el límite
app.use(express.json({ limit: "10mb" }));

// Documentación Swagger: genera una interfaz web interactiva
// para probar todos los endpoints sin necesitar Postman
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "API Biblioteca El Ferry"
}));

// Registro de rutas: cada módulo tiene su prefijo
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

// Middleware 404: si ninguna ruta coincidió, devuelve error
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Ruta no encontrada"
    });
});

// Middleware de errores: captura errores lanzados con next(error)
// en los controladores, evitando que el servidor se caiga
app.use(errorMiddleware);

module.exports = app;

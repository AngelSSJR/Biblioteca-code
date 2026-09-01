// =============================================
// error.middleware.js — MANEJO CENTRALIZADO DE ERRORES
// =============================================
//
// Este middleware se registra al FINAL de app.js (después de las rutas).
// Su objetivo: capturar CUALQUIER error que ocurra en la aplicación y
// responder con un JSON legible, en vez de dejar caer el servidor.
//
// FIRMA ESPECIAL (cuatro parámetros):
//   (err, req, res, next)
//   Express IDENTIFICA a un middleware de error justamente porque recibe
//   esos 4 parámetros.
//
// ¿CÓMO SE "LANZA" UN ERROR HACIA AQUÍ?
//   En los controladores se usa:
//     catch (error) { next(error) }
//   next(error) envía el error a este middleware automáticamente.
//   (Los middlewares normales solo usan next() sin argumento)
//
// ¿QUÉ HACE?
//   1. Muestra el error en la consola (err.stack) para depurar
//   2. Toma el código de estado (si se definió) o 500 por defecto
//   3. Responde con un JSON: { success: false, message }
//
// CÓDIGOS HTTP COMUNES:
//   400  → Validación o petición incorrecta
//   401  → No autenticado (falta token)
//   403  → No autorizado (rol sin permiso)
//   404  → No encontrado
//   409  → Conflicto (ej: registro con FK asociado)
//   500  → Error interno del servidor
// =============================================

const errorMiddleware = (err, req, res, next) => {
    // 1. Log en consola del stack de error (ayuda a depurar en desarrollo)
    console.error(err.stack);

    // 2. Si el error trae un código HTTP propio, lo usamos; sino 500
    //    (los controladores pueden hacer: const e = new Error("..."); e.statusCode = 400)
    const statusCode = err.statusCode || 500;
    const message = err.message || "Error interno del servidor";

    // 3. Respuesta JSON uniforme a lo largo de toda la API
    res.status(statusCode).json({
        success: false,
        message
    });
};

module.exports = errorMiddleware;

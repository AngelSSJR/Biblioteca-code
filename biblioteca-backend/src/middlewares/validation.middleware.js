// =============================================
// validation.middleware.js — VALIDACIÓN DE DATOS DE ENTRADA
// =============================================
//
// Este middleware valida el BODY de las peticiones (los datos que envía
// el frontend) ANTES de que lleguen al controlador.
//
// ¿POR QUÉ VALIDAR EN EL SERVIDOR?
//   El frontend puede tener validaciones visuales, pero UN ATACANTE puede
//   llamar a la API directamente (con Postman, cURL, etc.) saltándose
//   el frontend. Por eso las validaciones de seguridad SIEMPRE van en el
//   servidor. (Principio: "nunca confíes en la entrada del cliente")
//
// ¿CÓMO FUNCIONA?
//   Cada ruta define un "schema" (esquema de validación):
//     { name: "usuario_id", type: "number", required: true }
//   Esto significa: el campo debe llamarse usuario_id, ser número y ser obligatorio.
//
//   Si algo falla, responde 400 con la lista de errores y NO deja avanzar.
//   Si todo pasa, llama a next() para que siga al controlador.
//
// CAMPOS QUE PUEDE VALIDAR:
//   required  → obligatorio
//   type      → string, number, email
//   minLength → longitud mínima
//   maxLength → longitud máxima
//   pattern   → expresión regular (formato)
//   enum      → valor debe estar en la lista (ej: estados "Prestado, Devuelto")
// =============================================

const validationMiddleware = (schema) => {
    // Devuelve un middleware que recibe (req, res, next)
    return (req, res, next) => {
        const errors = [];

        // Recorre cada campo definido en el schema
        for (const field of schema) {
            const value = req.body[field.name];

            // 1. Verificación: ¿es obligatorio y no se envió?
            if (field.required && (value === undefined || value === null || value === "")) {
                errors.push(`${field.name} es obligatorio`);
                continue; // si falta, ya no tiene sentido validar más este campo
            }

            // 2. Solo valida si el campo llegó con algún valor
            if (value !== undefined && value !== null && value !== "") {
                // Tipo string
                if (field.type === "string" && typeof value !== "string") {
                    errors.push(`${field.name} debe ser una cadena de texto`);
                }

                // Tipo number (y que no sea NaN)
                if (field.type === "number" && (typeof value !== "number" || isNaN(value))) {
                    errors.push(`${field.name} debe ser un número`);
                }

                // Longitud mínima
                if (field.minLength && typeof value === "string" && value.length < field.minLength) {
                    errors.push(`${field.name} debe tener al menos ${field.minLength} caracteres`);
                }

                // Longitud máxima
                if (field.maxLength && typeof value === "string" && value.length > field.maxLength) {
                    errors.push(`${field.name} no debe exceder ${field.maxLength} caracteres`);
                }

                // Formato con expresión regular (ej: patrón de teléfono, etc.)
                if (field.pattern && typeof value === "string" && !field.pattern.test(value)) {
                    errors.push(`${field.name} tiene un formato inválido`);
                }

                // Valor dentro de una lista permitida (ej: enum de estados)
                if (field.enum && !field.enum.includes(value)) {
                    errors.push(`${field.name} debe ser uno de: ${field.enum.join(", ")}`);
                }

                // Validación de correo electrónico
                if (field.type === "email" && typeof value === "string") {
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(value)) {
                        errors.push(`${field.name} debe ser un correo electrónico válido`);
                    }
                }
            }
        }

        // Si hubo errores, respondo 400 con la lista y NO continúo
        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Error de validación",
                errors
            });
        }

        // Sin errores → paso al siguiente (el controlador)
        next();
    };
};

module.exports = validationMiddleware;

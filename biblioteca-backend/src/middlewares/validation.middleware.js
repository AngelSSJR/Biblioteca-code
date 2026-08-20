const validationMiddleware = (schema) => {
    return (req, res, next) => {
        const errors = [];

        for (const field of schema) {
            const value = req.body[field.name];

            if (field.required && (value === undefined || value === null || value === "")) {
                errors.push(`${field.name} es obligatorio`);
                continue;
            }

            if (value !== undefined && value !== null && value !== "") {
                if (field.type === "string" && typeof value !== "string") {
                    errors.push(`${field.name} debe ser una cadena de texto`);
                }

                if (field.type === "number" && (typeof value !== "number" || isNaN(value))) {
                    errors.push(`${field.name} debe ser un número`);
                }

                if (field.minLength && typeof value === "string" && value.length < field.minLength) {
                    errors.push(`${field.name} debe tener al menos ${field.minLength} caracteres`);
                }

                if (field.maxLength && typeof value === "string" && value.length > field.maxLength) {
                    errors.push(`${field.name} no debe exceder ${field.maxLength} caracteres`);
                }

                if (field.pattern && typeof value === "string" && !field.pattern.test(value)) {
                    errors.push(`${field.name} tiene un formato inválido`);
                }

                if (field.enum && !field.enum.includes(value)) {
                    errors.push(`${field.name} debe ser uno de: ${field.enum.join(", ")}`);
                }

                if (field.type === "email" && typeof value === "string") {
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(value)) {
                        errors.push(`${field.name} debe ser un correo electrónico válido`);
                    }
                }
            }
        }

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Error de validación",
                errors
            });
        }

        next();
    };
};

module.exports = validationMiddleware;
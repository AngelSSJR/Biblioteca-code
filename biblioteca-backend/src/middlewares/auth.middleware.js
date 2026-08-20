const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "biblioteca_el_ferry_secret";

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Acceso denegado. Token no proporcionado"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.usuario = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Token inválido o expirado"
        });
    }
};

const autorizar = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                success: false,
                message: "Acceso denegado. No autenticado"
            });
        }

        if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(req.usuario.rol_nombre)) {
            return res.status(403).json({
                success: false,
                message: "Acceso denegado. No tienes permisos para esta acción"
            });
        }

        next();
    };
};

module.exports = { authMiddleware, autorizar };
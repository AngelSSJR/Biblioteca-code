// =============================================
// auth.middleware.js — AUTENTICACIÓN Y AUTORIZACIÓN
// =============================================
//
// Este archivo tiene DOS middlewares importantes:
//
// A) AUTHENTICATION (autenticación) → "¿Quién eres?"
//    authMiddleware: verifica que la petición traiga un TOKEN VÁLIDO.
//    Si el token es correcto, guarda los datos del usuario en
//    req.usuario para que el siguiente middleware lo use.
//
// B) AUTHORIZATION (autorización) → "¿Puedes hacer esto?"
//    autorizar(...rolesPermitidos): comprueba que el rol del usuario
//    esté en la lista de roles permitidos para la ruta.
//
// ¿CÓMO FUNCIONA EL TOKEN (JWT)?
//   1. El usuario inicia sesión → el backend firma un JWT con jsonwebtoken
//   2. El JWT contiene { id, nombre, rol_nombre } + fecha de expiración (24h)
//   3. El frontend guarda el token en localStorage
//   4. En cada petición, el frontend lo envía así:
//      Authorization: Bearer <token>
//   5. Aquí se verifica con jwt.verify(token, JWT_SECRET)
//
// ¿POR QUÉ NO SE PUEDE FALSIFICAR?
//   El token está FIRMADO con una palabra secreta (JWT_SECRET) que solo
//   el backend conoce. Si alguien lo modifica, la firma ya no coincide.
//
// USO EN LAS RUTAS:
//   router.get("/", authMiddleware, autorizar("Administrador"), controller)
//   - authMiddleware: decodifica el token y carga req.usuario
//   - autorizar:  verifica que el rol esté permitido
// =============================================

const jwt = require("jsonwebtoken");

// Clave secreta para firmar/verificar tokens
// Se lee de .env; si no existe, usa una por defecto (solo para desarrollo)
const JWT_SECRET = process.env.JWT_SECRET || "biblioteca_el_ferry_secret";

// =============================================
// A) MIDDLEWARE DE AUTENTICACIÓN
// Se ejecuta ANTES del controlador en rutas protegidas.
// =============================================
const authMiddleware = (req, res, next) => {
    // 1. El token viene en el header "Authorization" con formato "Bearer xxx"
    const authHeader = req.headers.authorization;

    // Si el header no existe o no empieza con "Bearer " → no hay token
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Acceso denegado. Token no proporcionado"
        });
    }

    // 2. Extraigo solo el token (quitando la palabra "Bearer ")
    const token = authHeader.split(" ")[1];

    try {
        // 3. Verifico que el token sea válido y no haya expirado
        //    decoded contiene { id, nombre, rol_nombre, ... }
        const decoded = jwt.verify(token, JWT_SECRET);

        // 4. Guardo los datos del usuario en req para el siguiente middleware
        //    Así los controladores acceden con req.usuario.id, req.usuario.rol_nombre
        req.usuario = decoded;

        // 5. next() → pasa el control a la siguiente función (middleware o controlador)
        next();
    } catch (error) {
        // Token inválido o expirado
        return res.status(401).json({
            success: false,
            message: "Token inválido o expirado"
        });
    }
};

// =============================================
// B) MIDDLEWARE DE AUTORIZACIÓN (por rol)
// Esta función DEVUELVE otro middleware con los roles permitidos.
// Ej: autorizar("Administrador", "Bibliotecario")
// =============================================
const autorizar = (...rolesPermitidos) => {
    return (req, res, next) => {
        // Si no hay usuario autenticado (authMiddleware no corrió) → 401
        if (!req.usuario) {
            return res.status(401).json({
                success: false,
                message: "Acceso denegado. No autenticado"
            });
        }

        // Si se definieron roles y el del usuario NO está incluido → 403
        //   req.usuario.rol_nombre viene del JWT (ej: "Administrador")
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

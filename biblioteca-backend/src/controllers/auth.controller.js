const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "biblioteca_el_ferry_secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "24h";

const authController = {
    async login(req, res, next) {
        try {
            const { correo, contrasena } = req.body;

            if (!correo || !contrasena) {
                return res.status(400).json({
                    success: false,
                    message: "Correo y contraseña son obligatorios"
                });
            }

            const [rows] = await pool.execute(
                "SELECT u.*, r.nombre AS rol_nombre FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id WHERE u.correo = ?",
                [correo]
            );

            if (rows.length === 0) {
                return res.status(401).json({
                    success: false,
                    message: "Credenciales incorrectas"
                });
            }

            const usuario = rows[0];

            if (usuario.estado === "Inactivo") {
                return res.status(403).json({
                    success: false,
                    message: "Tu cuenta está desactivada. Contacta al administrador"
                });
            }

            const contrasenaValida = await bcrypt.compare(contrasena, usuario.contrasena);
            if (!contrasenaValida) {
                return res.status(401).json({
                    success: false,
                    message: "Credenciales incorrectas"
                });
            }

            const token = jwt.sign(
                {
                    id: usuario.id,
                    nombre: usuario.nombre,
                    apellido: usuario.apellido,
                    correo: usuario.correo,
                    rol_id: usuario.rol_id,
                    rol_nombre: usuario.rol_nombre
                },
                JWT_SECRET,
                { expiresIn: JWT_EXPIRES_IN }
            );

            res.status(200).json({
                success: true,
                message: "Inicio de sesión exitoso",
                data: {
                    token,
                    usuario: {
                        id: usuario.id,
                        nombre: usuario.nombre,
                        apellido: usuario.apellido,
                        correo: usuario.correo,
                        rol_id: usuario.rol_id,
                        rol_nombre: usuario.rol_nombre
                    }
                }
            });
        } catch (error) {
            next(error);
        }
    },

    async perfil(req, res, next) {
        try {
            const [rows] = await pool.execute(
                "SELECT u.id, u.nombre, u.apellido, u.correo, u.telefono, u.estado, r.nombre AS rol_nombre FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id WHERE u.id = ?",
                [req.usuario.id]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Usuario no encontrado"
                });
            }

            res.status(200).json({
                success: true,
                data: rows[0]
            });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = authController;
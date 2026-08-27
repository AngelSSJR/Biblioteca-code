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

            if (usuario.rol_id === 3) {
                return res.status(403).json({
                    success: false,
                    message: "Esta cuenta no tiene acceso a la aplicación web. Consulta al administrador"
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
                "SELECT u.id, u.nombre, u.apellido, u.documento, u.correo, u.telefono, u.direccion, u.foto, u.estado, u.rol_id, r.nombre AS rol_nombre FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id WHERE u.id = ?",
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
    },

    async actualizarPerfil(req, res, next) {
        try {
            const { nombre, apellido, tipo_documento, documento, correo, telefono, direccion } = req.body;

            if (!nombre || !apellido || !correo) {
                return res.status(400).json({
                    success: false,
                    message: "Nombre, apellido y correo son obligatorios"
                });
            }

            const usuario = await pool.execute(
                "SELECT id, correo FROM usuarios WHERE id = ?",
                [req.usuario.id]
            );

            if (usuario[0].length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Usuario no encontrado"
                });
            }

            if (correo !== usuario[0][0].correo) {
                const existe = await pool.execute(
                    "SELECT id FROM usuarios WHERE correo = ? AND id != ?",
                    [correo, req.usuario.id]
                );
                if (existe[0].length > 0) {
                    return res.status(400).json({
                        success: false,
                        message: "El correo ya está registrado por otro usuario"
                    });
                }
            }

            await pool.execute(
                "UPDATE usuarios SET nombre = ?, apellido = ?, tipo_documento = ?, documento = ?, correo = ?, telefono = ?, direccion = ? WHERE id = ?",
                [nombre, apellido, tipo_documento || null, documento || null, correo, telefono || null, direccion || null, req.usuario.id]
            );

            const [rows] = await pool.execute(
                "SELECT u.id, u.nombre, u.apellido, u.tipo_documento, u.documento, u.correo, u.telefono, u.direccion, u.foto, u.estado, u.rol_id, r.nombre AS rol_nombre FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id WHERE u.id = ?",
                [req.usuario.id]
            );

            res.status(200).json({
                success: true,
                message: "Perfil actualizado correctamente",
                data: rows[0]
            });
        } catch (error) {
            next(error);
        }
    },

    async actualizarFoto(req, res, next) {
        try {
            const { foto } = req.body;

            if (!foto) {
                return res.status(400).json({
                    success: false,
                    message: "La imagen es obligatoria"
                });
            }

            await pool.execute(
                "UPDATE usuarios SET foto = ? WHERE id = ?",
                [foto, req.usuario.id]
            );

            res.status(200).json({
                success: true,
                message: "Foto actualizada correctamente"
            });
        } catch (error) {
            next(error);
        }
    },

    async eliminarFoto(req, res, next) {
        try {
            await pool.execute(
                "UPDATE usuarios SET foto = NULL WHERE id = ?",
                [req.usuario.id]
            );

            res.status(200).json({
                success: true,
                message: "Foto eliminada correctamente"
            });
        } catch (error) {
            next(error);
        }
    },

    async cambiarPassword(req, res, next) {
        try {
            const { contrasenaActual, contrasenaNueva } = req.body;

            if (!contrasenaActual || !contrasenaNueva) {
                return res.status(400).json({
                    success: false,
                    message: "Contraseña actual y nueva contraseña son obligatorias"
                });
            }

            if (contrasenaNueva.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: "La nueva contraseña debe tener al menos 6 caracteres"
                });
            }

            const [rows] = await pool.execute(
                "SELECT contrasena FROM usuarios WHERE id = ?",
                [req.usuario.id]
            );

            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Usuario no encontrado"
                });
            }

            const contrasenaValida = await bcrypt.compare(contrasenaActual, rows[0].contrasena);
            if (!contrasenaValida) {
                return res.status(401).json({
                    success: false,
                    message: "La contraseña actual es incorrecta"
                });
            }

            const hash = await bcrypt.hash(contrasenaNueva, 10);
            await pool.execute(
                "UPDATE usuarios SET contrasena = ? WHERE id = ?",
                [hash, req.usuario.id]
            );

            res.status(200).json({
                success: true,
                message: "Contraseña actualizada correctamente"
            });
        } catch (error) {
            next(error);
        }
    }
};

module.exports = authController;
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

// =============================================
// auth.controller.js — AUTENTICACIÓN Y PERFIL
// =============================================
//
// Contiene las funciones de autenticación:
//   login            → iniciar sesión (genera el token JWT)
//   perfil           → obtener datos del usuario logueado
//   actualizarPerfil → editar los datos propios
//   actualizarFoto   → subir foto de perfil
//   eliminarFoto     → quitar foto de perfil
//   cambiarPassword  → cambiar la contraseña
//
// SEGURIDAD (importante para la exposición):
//   - bcrypt.hash / bcrypt.compare : las contraseñas NUNCA se guardan
//     en texto plano. Se guarda un "hash" (texto cifrado irreversible).
//   - jsonwebtoken : al loguearse se firma un JWT válido por 24h.
//     En cada petición, el middleware auth verifica ese token.
//
// ROLES:
//   - rol_id 3 = usuario común → NO puede acceder a la app web (403)
//   - estado "Inactivo" → no puede iniciar sesión (403)
// =============================================

const JWT_SECRET = process.env.JWT_SECRET || "biblioteca_el_ferry_secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "24h";

const authController = {
    // =============================================
    // POST /api/auth/login — Iniciar sesión
    // 1. Recibe correo + contraseña
    // 2. Busca el usuario por correo (JOIN con roles para traer el nombre del rol)
    // 3. Verifica: existe, no inactivo, rol permitido (≠3)
    // 4. Compara la contraseña con bcrypt
    // 5. Firma el token JWT y lo devuelve al frontend
    // =============================================
    async login(req, res, next) {
        try {
            const { correo, contrasena } = req.body;

            // 1. Validación básica de campos obligatorios
            if (!correo || !contrasena) {
                return res.status(400).json({
                    success: false,
                    message: "Correo y contraseña son obligatorios"
                });
            }

            // 2. Buscar el usuario por correo.
            //    JOIN con roles: así ya traigo el nombre del rol (ej. "Administrador")
            const [rows] = await pool.execute(
                "SELECT u.*, r.nombre AS rol_nombre FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id WHERE u.correo = ?",
                [correo]
            );

            // Usuario no encontrado
            if (rows.length === 0) {
                return res.status(401).json({
                    success: false,
                    message: "Credenciales incorrectas"
                });
            }

            const usuario = rows[0];

            // 3a. Cuenta desactivada (estado "Inactivo")
            if (usuario.estado === "Inactivo") {
                return res.status(403).json({
                    success: false,
                    message: "Tu cuenta está desactivada. Contacta al administrador"
                });
            }

            // 3b. Rol 3 = usuario común de la biblioteca: NO usa la app web
            if (usuario.rol_id === 3) {
                return res.status(403).json({
                    success: false,
                    message: "Esta cuenta no tiene acceso a la aplicación web. Consulta al administrador"
                });
            }

            // 4. Comparar la contraseña ingresada con el hash guardado.
            //    bcrypt.compare devuelve true si coinciden.
            const contrasenaValida = await bcrypt.compare(contrasena, usuario.contrasena);
            if (!contrasenaValida) {
                return res.status(401).json({
                    success: false,
                    message: "Credenciales incorrectas"
                });
            }

            // 5. Firmar el token JWT con los datos del usuario.
            //    Estos datos viajan dentro del token y se recuperarán
            //    con req.usuario en el middleware de autenticación.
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

            // 6. Devolver token + datos básicos del usuario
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

    // =============================================
    // GET /api/auth/perfil — datos del usuario logueado
    // req.usuario viene del middleware auth (contiene el id del JWT)
    // =============================================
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

    // =============================================
    // PUT /api/auth/perfil — actualizar los datos del propio perfil
    // =============================================
    async actualizarPerfil(req, res, next) {
        try {
            const { nombre, apellido, tipo_documento, documento, correo, telefono, direccion } = req.body;

            // Validación: nombre, apellido y correo son requeridos
            if (!nombre || !apellido || !correo) {
                return res.status(400).json({
                    success: false,
                    message: "Nombre, apellido y correo son obligatorios"
                });
            }

            // Verificar que el usuario exista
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

            // Si cambió el correo, validar que no esté en uso por OTRO usuario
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

            // Actualizar los datos (campos opcionales se guardan NULL si no llegan)
            await pool.execute(
                "UPDATE usuarios SET nombre = ?, apellido = ?, tipo_documento = ?, documento = ?, correo = ?, telefono = ?, direccion = ? WHERE id = ?",
                [nombre, apellido, tipo_documento || null, documento || null, correo, telefono || null, direccion || null, req.usuario.id]
            );

            // Volver a traer el usuario actualizado para responder con datos frescos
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

    // PUT /api/auth/foto — guardar la foto de perfil (en base64)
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

    // DELETE /api/auth/foto — quitar la foto de perfil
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

    // =============================================
    // PUT /api/auth/password — cambiar la contraseña
    // 1. Recibe la contraseña actual y la nueva
    // 2. Verifica que la actual sea correcta (bcrypt.compare)
    // 3. Genera un hash nuevo con bcrypt.hash y lo guarda
    // =============================================
    async cambiarPassword(req, res, next) {
        try {
            const { contrasenaActual, contrasenaNueva } = req.body;

            // Campos obligatorios
            if (!contrasenaActual || !contrasenaNueva) {
                return res.status(400).json({
                    success: false,
                    message: "Contraseña actual y nueva contraseña son obligatorias"
                });
            }

            // La nueva contraseña debe tener al menos 6 caracteres
            if (contrasenaNueva.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: "La nueva contraseña debe tener al menos 6 caracteres"
                });
            }

            // Obtener el hash actual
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

            // Verificar que la contraseña actual sea la correcta
            const contrasenaValida = await bcrypt.compare(contrasenaActual, rows[0].contrasena);
            if (!contrasenaValida) {
                return res.status(401).json({
                    success: false,
                    message: "La contraseña actual es incorrecta"
                });
            }

            // Hash de la nueva contraseña (salt de 10 rondas)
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
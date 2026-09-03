const bcrypt = require("bcrypt");
const Usuario = require("../models/usuario.model");
const Rol = require("../models/rol.model");
const { notificarAdministradores, detalleDe, detalleCambioDe } = require("../utils/notificador");

const SALT_ROUNDS = 10;

const PATRONES_DOCUMENTO = {
    CC: /^\d{6,10}$/,
    TI: /^\d{7,10}$/,
    CE: /^\d{6,12}$/,
    PA: /^[A-Za-z0-9]{5,15}$/,
};

const TIPOS_DOCUMENTO = ["CC", "TI", "CE", "PA"];

function validarDocumento(tipo_documento, documento) {
    if (!TIPOS_DOCUMENTO.includes(tipo_documento)) {
        return "El tipo de documento debe ser uno de: CC, TI, CE, PA";
    }
    if (typeof documento !== "string" || !documento.trim()) {
        return "El número de documento es obligatorio";
    }
    const patron = PATRONES_DOCUMENTO[tipo_documento];
    if (!patron.test(documento.trim())) {
        return "El número de documento no corresponde al tipo seleccionado";
    }
    return null;
}

// =============================================
// validarEdad(fecha_nacimiento, limite = 80)
// Valida la fecha de nacimiento y que la edad no supere el límite.
// Devuelve un mensaje de error o null si todo está bien.
// =============================================
function validarEdad(fecha_nacimiento, limite = 80) {
    if (!fecha_nacimiento) return null; // opcional
    const nac = new Date(fecha_nacimiento + "T00:00:00");
    if (isNaN(nac.getTime())) return "La fecha de nacimiento no es válida";

    const hoy = new Date();
    if (nac > hoy) return "La fecha de nacimiento no puede ser futura";

    // Edad en años (considera el día exacto)
    let edad = hoy.getFullYear() - nac.getFullYear();
    const cumpleMes = hoy.getMonth() - nac.getMonth();
    if (cumpleMes < 0 || (cumpleMes === 0 && hoy.getDate() < nac.getDate())) {
        edad -= 1;
    }
    if (edad > limite) {
        return `La edad no puede superar ${limite} años`;
    }
    return null;
}

const usuarioController = {
    async crear(req, res, next) {
        try {
            const { nombre, apellido, fecha_nacimiento, tipo_documento, documento, correo, telefono, contrasena, rol_id, estado } = req.body;

            const errorDocumento = validarDocumento(tipo_documento, documento);
            if (errorDocumento) {
                return res.status(400).json({
                    success: false,
                    message: "Error de validación",
                    errors: [errorDocumento]
                });
            }

            const errorEdad = validarEdad(fecha_nacimiento);
            if (errorEdad) {
                return res.status(400).json({
                    success: false,
                    message: "Error de validación",
                    errors: [errorEdad]
                });
            }

            const existente = await Usuario.buscarPorCorreo(correo);
            if (existente) {
                return res.status(409).json({
                    success: false,
                    message: "Ya existe un usuario con ese correo"
                });
            }

            const rol = await Rol.buscarPorId(rol_id);
            if (!rol) {
                return res.status(400).json({
                    success: false,
                    message: "El rol especificado no existe"
                });
            }

            const hash = await bcrypt.hash(contrasena, SALT_ROUNDS);
            const id = await Usuario.crear(nombre, apellido, fecha_nacimiento, tipo_documento, documento, correo, telefono, hash, rol_id, estado);
            const usuario = await Usuario.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_NUEVO",
                `Se registró el usuario ${usuario.nombre} ${usuario.apellido}`,
                { entidad: "usuario", entidad_id: id, detalle: detalleDe(usuario) }
            );

            res.status(201).json({
                success: true,
                message: "Usuario registrado correctamente",
                data: usuario
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerTodos(req, res, next) {
        try {
            const usuarios = await Usuario.obtenerTodos();
            res.status(200).json({
                success: true,
                data: usuarios
            });
        } catch (error) {
            next(error);
        }
    },

    async obtenerPorId(req, res, next) {
        try {
            const { id } = req.params;
            const usuario = await Usuario.buscarPorId(id);

            if (!usuario) {
                return res.status(404).json({
                    success: false,
                    message: "Usuario no encontrado"
                });
            }

            res.status(200).json({
                success: true,
                data: usuario
            });
        } catch (error) {
            next(error);
        }
    },

    async actualizar(req, res, next) {
        try {
            const { id } = req.params;
            const { nombre, apellido, fecha_nacimiento, tipo_documento, documento, correo, telefono, contrasena, rol_id, estado } = req.body;

            const existente = await Usuario.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Usuario no encontrado"
                });
            }

            if (tipo_documento || documento) {
                const errorDocumento = validarDocumento(tipo_documento, documento);
                if (errorDocumento) {
                    return res.status(400).json({
                        success: false,
                        message: "Error de validación",
                        errors: [errorDocumento]
                    });
                }
            }

            const errorEdad = validarEdad(fecha_nacimiento);
            if (errorEdad) {
                return res.status(400).json({
                    success: false,
                    message: "Error de validación",
                    errors: [errorEdad]
                });
            }

            const duplicado = await Usuario.buscarPorCorreo(correo);
            if (duplicado && duplicado.id !== parseInt(id)) {
                return res.status(409).json({
                    success: false,
                    message: "Ya existe otro usuario con ese correo"
                });
            }

            const rol = await Rol.buscarPorId(rol_id);
            if (!rol) {
                return res.status(400).json({
                    success: false,
                    message: "El rol especificado no existe"
                });
            }

            await Usuario.actualizar(id, nombre, apellido, fecha_nacimiento, tipo_documento, documento, correo, telefono, rol_id, estado);

            if (contrasena) {
                const hash = await bcrypt.hash(contrasena, SALT_ROUNDS);
                await Usuario.actualizarContrasena(id, hash);
            }

            const usuario = await Usuario.buscarPorId(id);

            await notificarAdministradores(
                "REGISTRO_ACTUALIZADO",
                `Se actualizó el usuario ${usuario.nombre} ${usuario.apellido}`,
                { entidad: "usuario", entidad_id: id, detalle: detalleCambioDe(existente, usuario) }
            );

            res.status(200).json({
                success: true,
                message: "Usuario actualizado correctamente",
                data: usuario
            });
        } catch (error) {
            next(error);
        }
    },

    async eliminar(req, res, next) {
        try {
            const { id } = req.params;

            const existente = await Usuario.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Usuario no encontrado"
                });
            }

            await Usuario.eliminar(id);

            await notificarAdministradores(
                "REGISTRO_ELIMINADO",
                `Se eliminó el usuario ${existente.nombre} ${existente.apellido}`,
                { entidad: "usuario", entidad_id: id, detalle: detalleDe(existente) }
            );

            res.status(200).json({
                success: true,
                message: "Usuario eliminado correctamente"
            });
        } catch (error) {
            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    success: false,
                    message: "No se puede eliminar el usuario porque tiene registros asociados"
                });
            }
            next(error);
        }
    }
};

module.exports = usuarioController;
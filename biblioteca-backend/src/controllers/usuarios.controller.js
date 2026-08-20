const bcrypt = require("bcrypt");
const Usuario = require("../models/usuario.model");
const Rol = require("../models/rol.model");

const SALT_ROUNDS = 10;

const usuarioController = {
    async crear(req, res, next) {
        try {
            const { nombre, apellido, correo, telefono, contrasena, rol_id, estado } = req.body;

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
            const id = await Usuario.crear(nombre, apellido, correo, telefono, hash, rol_id, estado);
            const usuario = await Usuario.buscarPorId(id);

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
            const { nombre, apellido, correo, telefono, contrasena, rol_id, estado } = req.body;

            const existente = await Usuario.buscarPorId(id);
            if (!existente) {
                return res.status(404).json({
                    success: false,
                    message: "Usuario no encontrado"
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

            await Usuario.actualizar(id, nombre, apellido, correo, telefono, rol_id, estado);

            if (contrasena) {
                const hash = await bcrypt.hash(contrasena, SALT_ROUNDS);
                await Usuario.actualizarContrasena(id, hash);
            }

            const usuario = await Usuario.buscarPorId(id);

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
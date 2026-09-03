const pool = require("../config/db");

const Usuario = {
    async crear(nombre, apellido, fecha_nacimiento, tipo_documento, documento, correo, telefono, contrasena, rol_id, estado) {
        const [result] = await pool.execute(
            "INSERT INTO usuarios (nombre, apellido, fecha_nacimiento, tipo_documento, documento, correo, telefono, contrasena, rol_id, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [nombre, apellido, fecha_nacimiento || null, tipo_documento || null, documento || null, correo, telefono, contrasena, rol_id, estado || "Activo"]
        );
        return result.insertId;
    },

    async buscarPorId(id) {
        const [rows] = await pool.execute(
            "SELECT u.id, u.nombre, u.apellido, u.fecha_nacimiento, u.tipo_documento, u.documento, u.correo, u.telefono, u.direccion, u.rol_id, u.estado, u.created_at, u.updated_at, r.nombre AS rol_nombre FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id WHERE u.id = ?",
            [id]
        );
        return rows[0] || null;
    },

    async buscarPorCorreo(correo) {
        const [rows] = await pool.execute("SELECT * FROM usuarios WHERE correo = ?", [correo]);
        return rows[0] || null;
    },

    async obtenerTodos() {
        const [rows] = await pool.execute(
            "SELECT u.id, u.nombre, u.apellido, u.fecha_nacimiento, u.tipo_documento, u.documento, u.correo, u.telefono, u.rol_id, u.estado, u.created_at, u.updated_at, r.nombre AS rol_nombre FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id ORDER BY u.id ASC"
        );
        return rows;
    },

    async actualizar(id, nombre, apellido, fecha_nacimiento, tipo_documento, documento, correo, telefono, rol_id, estado) {
        const [result] = await pool.execute(
            "UPDATE usuarios SET nombre = ?, apellido = ?, fecha_nacimiento = ?, tipo_documento = ?, documento = ?, correo = ?, telefono = ?, rol_id = ?, estado = ? WHERE id = ?",
            [nombre, apellido, fecha_nacimiento || null, tipo_documento || null, documento || null, correo, telefono, rol_id, estado, id]
        );
        return result.affectedRows;
    },

    async actualizarContrasena(id, contrasena) {
        const [result] = await pool.execute(
            "UPDATE usuarios SET contrasena = ? WHERE id = ?",
            [contrasena, id]
        );
        return result.affectedRows;
    },

    async actualizarPerfil(id, nombre, apellido, tipo_documento, documento, correo, telefono, direccion) {
        const [result] = await pool.execute(
            "UPDATE usuarios SET nombre = ?, apellido = ?, tipo_documento = ?, documento = ?, correo = ?, telefono = ?, direccion = ? WHERE id = ?",
            [nombre, apellido, tipo_documento || null, documento || null, correo, telefono || null, direccion || null, id]
        );
        return result.affectedRows;
    },

    async obtenerNotificables() {
        const [rows] = await pool.execute(
            "SELECT u.id, u.nombre, u.apellido, u.correo FROM usuarios u WHERE u.rol_id IN (1, 2) AND u.estado = 'Activo' ORDER BY u.id ASC"
        );
        return rows;
    },

    async eliminar(id) {
        const [result] = await pool.execute("DELETE FROM usuarios WHERE id = ?", [id]);
        return result.affectedRows;
    }
};

module.exports = Usuario;
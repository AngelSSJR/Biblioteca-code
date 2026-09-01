const pool = require("../config/db");

// =============================================
// notificacion.model.js — ACCESO A DATOS DE NOTIFICACIONES
// =============================================
// Capa SQL pura: solo consultas a la tabla "notificaciones".
// Sin lógica de negocio (eso va en el controlador / notificador).
//
// TABLA:
//   id PK, tipo ENUM(...), mensaje, entidad, entidad_id,
//   detalle JSON (string), usuario_id FK, leido TINYINT(0/1), created_at
//
// Funciones:
//   crear             → inserta una notificación
//   buscarPorId       → obtiene una por su id
//   obtenerPorUsuario → todas las de un usuario, más nuevas primero
//   contarNoLeidas    → cuántas NO leídas tiene un usuario (para el badge
//                       rojo del Navbar)
//   marcarLeida       → pone leido = 1 en una notificación
//   marcarTodasLeidas → marca todas las no leídas del usuario
// =============================================

const Notificacion = {
    // Crea una notificación y devuelve su id
    // entidad/entidad_id/detalle son opcionales (se guardan NULL si no llegan)
    async crear(tipo, mensaje, usuario_id, entidad, entidad_id, detalle) {
        const [result] = await pool.execute(
            "INSERT INTO notificaciones (tipo, mensaje, entidad, entidad_id, detalle, usuario_id) VALUES (?, ?, ?, ?, ?, ?)",
            [tipo, mensaje, entidad || null, entidad_id || null, detalle || null, usuario_id]
        );
        return result.insertId;
    },

    // Obtiene una notificación por su id (o null si no existe)
    async buscarPorId(id) {
        const [rows] = await pool.execute(
            "SELECT * FROM notificaciones WHERE id = ?",
            [id]
        );
        return rows[0] || null;
    },

    // Todas las notificaciones de un usuario, ordenadas de más nueva a más antigua
    // (ORDER BY created_at DESC) — se usa para llenar el modal de la campana
    async obtenerPorUsuario(usuario_id) {
        const [rows] = await pool.execute(
            "SELECT * FROM notificaciones WHERE usuario_id = ? ORDER BY created_at DESC",
            [usuario_id]
        );
        return rows;
    },

    // Cuenta cuántas notificaciones NO leídas (leido = 0) tiene un usuario.
    // Se usa para mostrar el contador rojo en el icono de la campana.
    async contarNoLeidas(usuario_id) {
        const [rows] = await pool.execute(
            "SELECT COUNT(*) AS total FROM notificaciones WHERE usuario_id = ? AND leido = 0",
            [usuario_id]
        );
        return rows[0].total;
    },

    // Marca UNA notificación como leída (cuando el usuario hace clic en ella)
    async marcarLeida(id) {
        const [result] = await pool.execute(
            "UPDATE notificaciones SET leido = 1 WHERE id = ?",
            [id]
        );
        return result.affectedRows;
    },

    // Marca TODAS las no leídas de un usuario como leídas (botón "marcar todas")
    async marcarTodasLeidas(usuario_id) {
        const [result] = await pool.execute(
            "UPDATE notificaciones SET leido = 1 WHERE usuario_id = ? AND leido = 0",
            [usuario_id]
        );
        return result.affectedRows;
    }
};

module.exports = Notificacion;
const Usuario = require("../models/usuario.model");
const Notificacion = require("../models/notificacion.model");

const CAMPOS_DETALLE = [
    "titulo", "nombre", "apellido", "correo", "telefono", "documento", "tipo_documento",
    "cantidad", "disponibles", "cantidad_perdida", "isbn", "idioma", "estado",
    "fecha_prestamo", "fecha_devolucion", "motivo", "usuario_nombre", "usuario_apellido"
];

function detalleDe(objeto) {
    if (!objeto) return null;
    const resultado = {};
    for (const campo of CAMPOS_DETALLE) {
        if (objeto[campo] !== undefined && objeto[campo] !== null) {
            resultado[campo] = objeto[campo];
        }
    }
    return Object.keys(resultado).length ? JSON.stringify(resultado) : null;
}

async function notificarAdministradores(tipo, mensaje, opciones = {}) {
    const usuarios = await Usuario.obtenerNotificables();
    const { entidad, entidad_id, detalle } = opciones;
    for (const usuario of usuarios) {
        await Notificacion.crear(tipo, mensaje, usuario.id, entidad, entidad_id, detalle);
    }
}

module.exports = { notificarAdministradores, detalleDe };
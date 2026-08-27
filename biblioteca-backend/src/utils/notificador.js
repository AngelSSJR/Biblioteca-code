const Usuario = require("../models/usuario.model");
const Notificacion = require("../models/notificacion.model");

async function notificarAdministradores(tipo, mensaje) {
    const admins = await Usuario.obtenerAdmins();
    for (const admin of admins) {
        await Notificacion.crear(tipo, mensaje, admin.id);
    }
}

module.exports = { notificarAdministradores };
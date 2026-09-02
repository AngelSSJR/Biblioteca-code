const Usuario = require("../models/usuario.model");
const Notificacion = require("../models/notificacion.model");

// =============================================
// notificador.js — GENERADOR DE NOTIFICACIONES AUTOMÁTICAS
// =============================================
//
// ¿QUÉ ES?
//   Una utilidad central que permite que CUALQUIER módulo del backend
//   cree notificaciones automáticas al hacer una operación (crear,
//   actualizar, eliminar).
//
// ¿POR QUÉ CENTRALIZADO?
//   En vez de escribir la lógica de insertar notificaciones en cada
//   controlador, se define UNA vez aquí y se reutiliza en todos.
//   Esto sigue el principio DRY (Don't Repeat Yourself).
//
// ¿CÓMO SE USA?
//   En un controlador:
//     const { notificarAdministradores } = require("../utils/notificador");
//     await notificarAdministradores(
//       "NUEVO_PRESTAMO",                          // tipo
//       `Nuevo préstamo del libro "${titulo}"`,    // mensaje
//       { entidad: "prestamo", entidad_id: id, detalle: detalleDe(prestamo) }
//     );
//
// TABLA "notificaciones":
//   id, tipo (enum), mensaje, entidad, entidad_id, detalle (JSON),
//   usuario_id, leido (0/1), created_at
// =============================================

// Lista de campos que se incluyen en el "detalle" JSON de la notificación
// (los que son útiles para mostrar información al usuario)
const CAMPOS_DETALLE = [
    "titulo", "nombre", "apellido", "correo", "telefono", "documento", "tipo_documento",
    "cantidad", "disponibles", "cantidad_perdida", "isbn", "idioma", "estado",
    "fecha", "fecha_prestamo", "fecha_devolucion", "motivo", "usuario_nombre", "usuario_apellido"
];

// =============================================
// detalleDe(objeto)
// Convierte un objeto (ej: un préstamo o libro DEVUELTO por el modelo)
// en un JSON con SOLO los campos relevantes.
// Deja fuera campos pesados (imagen, fechas internas) y vacíos.
// Devuelve null si no hay ningún campo útil.
// =============================================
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

// =============================================
// detalleCambioDe(existente, nuevo)
// Calcula SOLO los campos que CAMBIARON entre el registro anterior y el
// actualizado, para resaltar la diferencia en las notificaciones.
// Devuelve un JSON con la forma:
//   {
//     "cambios": {
//       "estado":   { "anterior": "Disponible", "nuevo": "Inactivo" },
//       "cantidad": { "anterior": 10,            "nuevo": 8 }
//     }
//   }
// Los valores se comparan como texto para ignorar diferencias de formato.
// Devuelve null si no hay cambios o si falta alguno de los dos objetos.
// =============================================
function detalleCambioDe(existente, nuevo) {
    if (!existente || !nuevo) return null;
    const cambios = {};
    for (const campo of CAMPOS_DETALLE) {
        const anterior = existente[campo];
        const actual = nuevo[campo];
        if (actual === undefined || actual === null) continue;
        if (
            anterior === undefined ||
            anterior === null ||
            String(anterior) !== String(actual)
        ) {
            cambios[campo] = {
                anterior: anterior === undefined || anterior === null ? "(vacío)" : anterior,
                nuevo: actual
            };
        }
    }
    return Object.keys(cambios).length ? JSON.stringify({ cambios }) : null;
}

// =============================================
// notificarAdministradores(tipo, mensaje, opciones)
// Crea una notificación para CADA usuario notificable (admins + bibliotecarios).
//
// 1. Usuario.obtenerNotificables() → consulta la BD a los usuarios
//    con rol_id IN (1, 2) y estado activo
// 2. Por cada uno, inserta una notificación con los mismos datos
// 3. Si hay 3 admins → se crean 3 notificaciones (una por usuario)
//
// opciones: { entidad, entidad_id, detalle }
//    entidad    → qué tipo de objeto genera la notificación ("libro", "prestamo")
//    entidad_id → id del objeto
//    detalle    → JSON con los datos relevantes (usar detalleDe())
// =============================================
async function notificarAdministradores(tipo, mensaje, opciones = {}) {
    // 1. Obtener todos los usuarios.notificables (admins y bibliotecarios activos)
    const usuarios = await Usuario.obtenerNotificables();
    const { entidad, entidad_id, detalle } = opciones;

    // 2. Insertar una notificación por cada usuario notificable
    for (const usuario of usuarios) {
        await Notificacion.crear(tipo, mensaje, usuario.id, entidad, entidad_id, detalle);
    }
}

module.exports = { notificarAdministradores, detalleDe, detalleCambioDe };

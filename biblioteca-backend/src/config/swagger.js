const swaggerJSDoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "API Biblioteca El Ferry",
            version: "1.0.0",
            description: "API REST para el Sistema de Gestión de Biblioteca El Ferry",
            contact: {
                name: "El Ferry"
            }
        },
        servers: [
            {
                url: "http://localhost:3000",
                description: "Servidor de desarrollo"
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT"
                }
            },
            schemas: {
                Rol: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        nombre: { type: "string" },
                        descripcion: { type: "string" },
                        estado: { type: "string", enum: ["Activo", "Inactivo"] }
                    }
                },
                Usuario: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        nombre: { type: "string" },
                        apellido: { type: "string" },
                        correo: { type: "string", format: "email" },
                        telefono: { type: "string" },
                        rol_id: { type: "integer" },
                        estado: { type: "string", enum: ["Activo", "Inactivo"] }
                    }
                },
                Autor: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        nombre: { type: "string" },
                        apellido: { type: "string" },
                        estado: { type: "string", enum: ["Activo", "Inactivo"] }
                    }
                },
                Categoria: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        nombre: { type: "string" },
                        descripcion: { type: "string" },
                        estado: { type: "string", enum: ["Activo", "Inactivo"] }
                    }
                },
                Libro: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        titulo: { type: "string" },
                        autor_id: { type: "integer" },
                        categoria_id: { type: "integer" },
                        imagen: { type: "string", nullable: true },
                        cantidad: { type: "integer" },
                        disponibles: { type: "integer" },
                        cantidad_perdida: { type: "integer" },
                        isbn: { type: "string", nullable: true },
                        idioma: { type: "string" },
                        estado: { type: "string", enum: ["Disponible", "No disponible", "Inactivo"] }
                    }
                },
                Prestamo: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        usuario_id: { type: "integer" },
                        registrado_por: { type: "string" },
                        fecha_prestamo: { type: "string", format: "date" },
                        fecha_devolucion: { type: "string", format: "date" },
                        estado: { type: "string", enum: ["Prestado", "Devuelto", "Vencido", "Cancelado"] }
                    }
                },
                Devolucion: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        prestamo_id: { type: "integer" },
                        usuario_id: { type: "integer" },
                        libro_id: { type: "integer" },
                        cantidad: { type: "integer" },
                        fecha_real_devolucion: { type: "string", format: "date" },
                        estado: { type: "string", enum: ["Devuelto", "Parcial"] }
                    }
                },
                Perdida: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        usuario_id: { type: "integer" },
                        libro_id: { type: "integer" },
                        cantidad: { type: "integer" },
                        fecha: { type: "string", format: "date" },
                        motivo: { type: "string" },
                        estado: { type: "string", enum: ["Reportada", "Resuelta"] }
                    }
                },
                Notificacion: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        tipo: { type: "string", enum: ["PRESTAMO_VENCIDO", "NUEVO_PRESTAMO", "BAJA_DISPONIBILIDAD", "LIBRO_PERDIDO", "DEVOLUCION"] },
                        mensaje: { type: "string" },
                        usuario_id: { type: "integer" },
                        leido: { type: "boolean" }
                    }
                },
                Error: {
                    type: "object",
                    properties: {
                        success: { type: "boolean", example: false },
                        message: { type: "string" }
                    }
                }
            }
        }
    },
    apis: ["./src/routes/*.js"]
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
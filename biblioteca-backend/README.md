# API Biblioteca El Ferry

Backend REST para el Sistema de Gestion de Biblioteca El Ferry.

## Tecnologias

- **Node.js** + **Express.js** - Servidor y rutas
- **MySQL** + **mysql2** - Base de datos
- **JWT** - Autenticacion
- **bcrypt** - Hash de contrasenas
- **Swagger** - Documentacion API
- **CORS** - Comunicacion con frontend React

## Requisitos

- Node.js >= 18
- MySQL >= 8
- npm

## Instalacion

```bash
npm install
```

## Configuracion

Copiar `.env.example` a `.env` y configurar:

```env
PORT=3000

DB_HOST=localhost
DB_PORT=3306
DB_NAME=biblioteca_el_ferry
DB_USER=root
DB_PASSWORD=tu_password

JWT_SECRET=tu_secret_aqui
JWT_EXPIRES_IN=24h

CORS_ORIGIN=http://localhost:5173
```

## Base de datos

El archivo SQL esta en `bibliotecaCode1.0/database/biblioteca_el_ferry.sql`. Ejecutarlo en MySQL para crear la base de datos con datos de prueba.

Para crear la tabla de notificaciones:
```bash
node src/utils/create-notif-table.js
```

## Ejecucion

```bash
# Desarrollo (con nodemon)
npm run dev

# Produccion
npm start
```

El servidor inicia en `http://localhost:3000`

## Documentacion Swagger

Disponible en: `http://localhost:3000/api-docs`

## Estructura del proyecto

```
biblioteca-backend/
├── src/
│   ├── config/
│   │   ├── db.js              # Pool de conexion MySQL
│   │   └── swagger.js         # Configuracion Swagger
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── autor.controller.js
│   │   ├── categoria.controller.js
│   │   ├── devolucion.controller.js
│   │   ├── libro.controller.js
│   │   ├── notificacion.controller.js
│   │   ├── perdida.controller.js
│   │   ├── prestamo.controller.js
│   │   ├── rol.controller.js
│   │   └── usuarios.controller.js
│   ├── middlewares/
│   │   ├── auth.middleware.js      # JWT + autorizacion por roles
│   │   ├── error.middleware.js     # Manejo centralizado de errores
│   │   └── validation.middleware.js # Validacion de entradas
│   ├── models/
│   │   ├── autor.model.js
│   │   ├── categoria.model.js
│   │   ├── devolucion.model.js
│   │   ├── libro.model.js
│   │   ├── notificacion.model.js
│   │   ├── perdida.model.js
│   │   ├── prestamo.model.js
│   │   ├── rol.model.js
│   │   └── usuario.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── autor.routes.js
│   │   ├── categoria.routes.js
│   │   ├── devolucion.routes.js
│   │   ├── health.routes.js
│   │   ├── libro.routes.js
│   │   ├── notificacion.routes.js
│   │   ├── perdida.routes.js
│   │   ├── prestamo.routes.js
│   │   ├── rol.routes.js
│   │   └── usuario.routes.js
│   ├── app.js
│   └── server.js
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Endpoints

### Health
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/health` | Estado de la API |

### Auth
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| POST | `/api/auth/login` | Iniciar sesion |
| GET | `/api/auth/perfil` | Perfil (requiere token) |

### Roles
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/roles` | Listar roles |
| GET | `/api/roles/:id` | Obtener rol |
| POST | `/api/roles` | Crear rol |
| PUT | `/api/roles/:id` | Actualizar rol |
| DELETE | `/api/roles/:id` | Eliminar rol |

### Usuarios
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/usuarios` | Listar usuarios |
| GET | `/api/usuarios/:id` | Obtener usuario |
| POST | `/api/usuarios` | Crear usuario |
| PUT | `/api/usuarios/:id` | Actualizar usuario |
| DELETE | `/api/usuarios/:id` | Eliminar usuario |

### Autores
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/autores` | Listar autores |
| GET | `/api/autores/:id` | Obtener autor |
| POST | `/api/autores` | Crear autor |
| PUT | `/api/autores/:id` | Actualizar autor |
| DELETE | `/api/autores/:id` | Eliminar autor |

### Categorias
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/categorias` | Listar categorias |
| GET | `/api/categorias/:id` | Obtener categoria |
| POST | `/api/categorias` | Crear categoria |
| PUT | `/api/categorias/:id` | Actualizar categoria |
| DELETE | `/api/categorias/:id` | Eliminar categoria |

### Libros
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/libros` | Listar libros (buscar?term=) |
| GET | `/api/libros/:id` | Obtener libro |
| POST | `/api/libros` | Crear libro |
| PUT | `/api/libros/:id` | Actualizar libro |
| DELETE | `/api/libros/:id` | Eliminar libro |

### Prestamos
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/prestamos` | Listar (filtro: estado, fechas) |
| GET | `/api/prestamos/:id` | Obtener con detalle |
| POST | `/api/prestamos` | Crear (con transaccion) |
| PUT | `/api/prestamos/:id` | Actualizar |
| DELETE | `/api/prestamos/:id` | Eliminar (devuelve cantidades) |

### Devoluciones
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/devoluciones` | Listar devoluciones |
| GET | `/api/devoluciones/:id` | Obtener devolucion |
| POST | `/api/devoluciones` | Registrar devolucion |

### Perdidas
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/perdidas` | Listar perdidas |
| GET | `/api/perdidas/:id` | Obtener perdida |
| POST | `/api/perdidas` | Registrar perdida |
| PUT | `/api/perdidas/:id` | Actualizar (reportar/resolver) |

### Notificaciones
| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/api/notificaciones/usuario/:id` | Notificaciones + no leidas |
| GET | `/api/notificaciones/:id` | Obtener notificacion |
| POST | `/api/notificaciones` | Crear notificacion |
| PUT | `/api/notificaciones/:id/leida` | Marcar leida |
| PUT | `/api/notificaciones/usuario/:id/marcar-todas-leidas` | Marcar todas |

## Credenciales de prueba

| Correo | Contrasena | Rol |
|--------|-----------|-----|
| juan@gmail.com | 123456 | Administrador |
| maria.lopez@gmail.com | 123456 | Bibliotecario |
| pedro.gomez@gmail.com | 123456 | Usuario |

## Autenticacion

```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"correo":"juan@gmail.com","contrasena":"123456"}'

# Usar token en rutas protegidas
curl http://localhost:3000/api/auth/perfil \
  -H "Authorization: Bearer <token>"
```

## Pruebas con Postman

1. Login: `POST /api/auth/login` con credenciales
2. Copiar el `token` de la respuesta
3. En Postman, ir a Authorization > Bearer Token y pegar el token
4. Probar los endpoints protegidos

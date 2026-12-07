import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import sequelize from './config/bd.js';
import './modelos/Producto.js';
import './modelos/Usuario.js';
import './modelos/LogAcceso.js';
import authRutas from './rutas/authRutas.js';
import productoRutas from './rutas/productoRutas.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.set('trust proxy', 1);

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : '*';

app.use(
  cors({
    origin: corsOrigins,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, servicio: 'peluches-backend' });
});

const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'API Inventario Peluches (SGI-Peluches)',
    version: '1.0.0',
    description:
      'API REST con autenticación, roles, recuperación por código de 6 dígitos, borrado lógico y log de accesos.',
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Estado del servidor',
        responses: { 200: { description: 'Servidor activo' } },
      },
    },
    '/api/auth/registro': {
      post: {
        tags: ['Autenticación'],
        summary: 'Registrar nuevo usuario',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nombre', 'email', 'password'],
                properties: {
                  nombre: { type: 'string', example: 'Alan Peralta' },
                  email: { type: 'string', example: 'alan@ejemplo.com' },
                  password: { type: 'string', example: 'ClaveSegura123!' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Usuario registrado' },
          400: { description: 'Datos inválidos o correo ya registrado' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Iniciar sesión con CAPTCHA',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'jc1842211@gmail.com' },
                  password: { type: 'string', example: 'TuPassword123' },
                  captchaRespuesta: { type: 'number', example: 12 },
                  captchaEsperado: { type: 'number', example: 12 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Inicio de sesión exitoso' },
          401: { description: 'Credenciales inválidas' },
          423: { description: 'Cuenta bloqueada temporalmente' },
        },
      },
    },
    '/api/auth/recuperar': {
      post: {
        tags: ['Autenticación'],
        summary: 'Solicitar código de recuperación de 6 dígitos por correo',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email'],
                properties: {
                  email: { type: 'string', example: 'jc1842211@gmail.com' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Código enviado si el correo existe' },
        },
      },
    },
    '/api/auth/restablecer': {
      post: {
        tags: ['Autenticación'],
        summary: 'Restablecer contraseña con código de 6 dígitos',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'nuevaPassword'],
                properties: {
                  email: { type: 'string', example: 'jc1842211@gmail.com' },
                  codigo: { type: 'string', example: '198869' },
                  token: { type: 'string', example: '198869' },
                  nuevaPassword: { type: 'string', example: 'NuevaClave456!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Contraseña restablecida' },
          400: { description: 'Código inválido, expirado o datos inválidos' },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Autenticación'],
        summary: 'Cerrar sesión y registrar evento LOGOUT',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Sesión cerrada' },
          401: { description: 'No autorizado' },
        },
      },
    },
    '/api/auth/logs': {
      get: {
        tags: ['Auditoría'],
        summary: 'Listar logs de acceso (admin)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Listado de logs de acceso' },
          401: { description: 'No autorizado' },
          403: { description: 'Requiere rol admin' },
        },
      },
    },
    '/api/productos': {
      get: {
        tags: ['Productos'],
        summary: 'Listar productos activos',
        responses: { 200: { description: 'Lista de productos' } },
      },
      post: {
        tags: ['Productos'],
        summary: 'Crear producto',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Producto creado' } },
      },
    },
    '/api/productos/{id}': {
      put: {
        tags: ['Productos'],
        summary: 'Actualizar producto',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        responses: { 200: { description: 'Producto actualizado' } },
      },
      delete: {
        tags: ['Productos'],
        summary: 'Eliminación lógica de producto',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        responses: { 200: { description: 'Producto desactivado' } },
      },
    },
  },
};

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/api/auth', authRutas);
app.use('/api/productos', productoRutas);

const iniciarServidor = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en puerto ${PORT}`);
      console.log(`Swagger en /api/docs`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error);
  }
};

iniciarServidor();
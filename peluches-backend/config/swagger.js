export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'SGI-Peluches API',
    version: '1.0.0',
    description:
      'API REST para gestión de inventario de peluches, autenticación con CAPTCHA, recuperación por código de 6 dígitos y auditoría de accesos.',
  },
  servers: [
    {
      url: 'http://localhost:4000',
      description: 'Servidor local de desarrollo',
    },
  ],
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
          201: { description: 'Usuario registrado correctamente' },
          400: { description: 'Datos inválidos o correo ya registrado' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Iniciar sesión con validación de CAPTCHA',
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
                  captchaRespuesta: { type: 'number', example: 15 },
                  captchaEsperado: { type: 'number', example: 15 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login exitoso, devuelve token JWT y datos de usuario' },
          401: { description: 'Credenciales inválidas' },
          423: { description: 'Cuenta bloqueada por intentos fallidos' },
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
          200: { description: 'Código enviado si el correo está registrado' },
        },
      },
    },
    '/api/auth/restablecer': {
      post: {
        tags: ['Autenticación'],
        summary: 'Restablecer contraseña usando correo, código de 6 dígitos y nueva contraseña',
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
          200: { description: 'Contraseña actualizada correctamente' },
          400: { description: 'Código inválido, expirado o datos inválidos' },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Autenticación'],
        summary: 'Cerrar sesión y registrar evento LOGOUT en logs_acceso',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Sesión cerrada y registrada' },
          401: { description: 'Token ausente o inválido' },
        },
      },
    },
    '/api/auth/logs': {
      get: {
        tags: ['Auditoría'],
        summary: 'Listar registros de acceso (solo rol admin)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Listado de eventos de logs_acceso' },
          401: { description: 'No autenticado' },
          403: { description: 'Acceso denegado (requiere rol admin)' },
        },
      },
    },
  },
};
import { Router } from 'express';
import { body } from 'express-validator';
import {
  registro,
  login,
  solicitarRecuperacion,
  restablecerPassword,
  listarLogsAcceso,
  logout,
} from '../controladores/authControlador.js';
import { validarCampos } from '../middlewares/validarMiddleware.js';
import { verificarToken, permitirRoles } from '../middlewares/authMiddleware.js';

const router = Router();

router.post(
  '/registro',
  [
    body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('email').isEmail().withMessage('Correo electrónico inválido'),
    body('password').isLength({ min: 6 }).withMessage('Mínimo 6 caracteres'),
  ],
  validarCampos,
  registro
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Correo electrónico inválido'),
    body('password').notEmpty().withMessage('La contraseña es obligatoria'),
  ],
  validarCampos,
  login
);

router.post(
  '/recuperar',
  [body('email').isEmail().withMessage('Correo electrónico inválido')],
  validarCampos,
  solicitarRecuperacion
);

router.post(
  '/restablecer',
  [
    body('email').isEmail().withMessage('Correo electrónico inválido'),
    body('codigo')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ min: 4, max: 128 })
      .withMessage('Código inválido'),
    body('token')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ min: 4, max: 128 })
      .withMessage('Código inválido'),
    body().custom((reqBody) => {
      if (!reqBody.codigo && !reqBody.token) {
        throw new Error('Debes ingresar el código de 6 dígitos');
      }
      return true;
    }),
    body('nuevaPassword').isLength({ min: 6 }).withMessage('Mínimo 6 caracteres'),
  ],
  validarCampos,
  restablecerPassword
);

router.get('/logs', verificarToken, permitirRoles('admin'), listarLogsAcceso);
router.post('/logout', verificarToken, logout);

export default router;
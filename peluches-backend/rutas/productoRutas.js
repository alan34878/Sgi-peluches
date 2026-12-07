import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  listarProductos,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
} from '../controladores/productoControlador.js';
import { validarCampos } from '../middlewares/validarMiddleware.js';

const router = Router();

const reglasProducto = [
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('categoria').trim().notEmpty().withMessage('La categoria es obligatoria'),
  body('precio').isFloat({ gt: 0 }).withMessage('El precio debe ser mayor a 0'),
  body('stock').isInt({ min: 0 }).withMessage('El stock debe ser un entero mayor o igual a 0'),
];

router.get('/', listarProductos);
router.post('/', reglasProducto, validarCampos, crearProducto);
router.put(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID invalido'), ...reglasProducto],
  validarCampos,
  actualizarProducto
);
router.delete(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('ID invalido')],
  validarCampos,
  eliminarProducto
);

export default router;
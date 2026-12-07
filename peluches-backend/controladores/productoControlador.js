import Producto from '../modelos/Producto.js';

export const listarProductos = async (req, res) => {
  try {
    const incluirInactivos = req.query.inactivos === 'true';
    const where = incluirInactivos ? {} : { activo: true };

    const productos = await Producto.findAll({
      where,
      order: [['id', 'ASC']],
    });
    res.json(productos);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener productos', error: error.message });
  }
};

export const crearProducto = async (req, res) => {
  try {
    const { nombre, categoria, precio, stock } = req.body;
    const nuevo = await Producto.create({
      nombre: nombre.trim(),
      categoria: categoria.trim(),
      precio: Number(precio),
      stock: Number(stock),
      activo: true,
    });
    res.status(201).json(nuevo);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al crear producto', error: error.message });
  }
};

export const actualizarProducto = async (req, res) => {
  try {
    const producto = await Producto.findByPk(req.params.id);
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    const { nombre, categoria, precio, stock, activo } = req.body;
    await producto.update({
      ...(nombre !== undefined && { nombre: nombre.trim() }),
      ...(categoria !== undefined && { categoria: categoria.trim() }),
      ...(precio !== undefined && { precio: Number(precio) }),
      ...(stock !== undefined && { stock: Number(stock) }),
      ...(activo !== undefined && { activo: Boolean(activo) }),
    });

    res.json(producto);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al actualizar producto', error: error.message });
  }
};

export const eliminarProducto = async (req, res) => {
  try {
    const producto = await Producto.findByPk(req.params.id);
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    await producto.update({ activo: false });
    res.json({ mensaje: 'Producto desactivado (eliminacion logica)', producto });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al eliminar producto', error: error.message });
  }
};
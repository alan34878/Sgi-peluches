import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { productosService } from '../services/api'

const Ctx = createContext(null)
const uid = () => Math.random().toString(36).slice(2, 10)
const entry = (type, qty, note) => ({ id: uid(), type, qty, note, date: new Date().toISOString() })


const toFront = (p) => ({
  id: p.id,
  sku: p.sku || `PL-${String(p.id).padStart(3, '0')}`,
  name: p.nombre ?? p.name ?? '',
  category: p.categoria ?? p.category ?? 'General',
  size: p.tamanio ?? p.size ?? 'Mediano',
  material: p.material ?? 'Felpa suave',
  emoji: p.emoji ?? '🧸',
  stock: Number(p.stock ?? 0),
  min: Number(p.stockMinimo ?? p.min ?? 5),
  price: Number(p.precio ?? p.price ?? 0),
  activo: p.activo ?? true,
  history: Array.isArray(p.history) ? p.history : [],
})

// Adapta un producto del formulario frontend al formato que espera el backend
const toBack = (data) => ({
  sku: data.sku,
  nombre: data.name,
  categoria: data.category,
  tamanio: data.size,
  material: data.material,
  emoji: data.emoji,
  stock: Number(data.stock),
  stockMinimo: Number(data.min ?? 5),
  precio: Number(data.price),
})

export function InventoryProvider({ children }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  const cargar = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await productosService.listar()
      const lista = Array.isArray(data) ? data : data.productos || []
      setProducts(lista.map(toFront))
    } catch (err) {
      console.error('Error al cargar productos desde la API:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const add = useCallback(async (data) => {
    const { data: resp } = await productosService.crear(toBack(data))
    const creado = toFront(resp.producto || resp)
    creado.history = [entry('entrada', creado.stock, 'Stock inicial')]
    setProducts((ps) => [creado, ...ps])
    return creado
  }, [])

  const update = useCallback(async (id, data) => {
    const { data: resp } = await productosService.actualizar(id, toBack(data))
    const actualizado = toFront(resp.producto || resp)
    setProducts((ps) =>
      ps.map((p) => {
        if (p.id !== id) return p
        const diff = actualizado.stock - p.stock
        return {
          ...actualizado,
          history: diff
            ? [entry('ajuste', diff, 'Ajuste desde edición'), ...p.history].slice(0, 30)
            : p.history,
        }
      })
    )
    return actualizado
  }, [])

  const remove = useCallback(async (id) => {
    await productosService.eliminarLogico(id)
    setProducts((ps) => ps.filter((p) => p.id !== id))
  }, [])

  const move = useCallback(
    async (id, delta) => {
      const actual = products.find((p) => p.id === id)
      if (!actual || actual.stock + delta < 0) return

      const nuevoStock = actual.stock + delta
      const { data: resp } = await productosService.actualizar(
        id,
        toBack({ ...actual, stock: nuevoStock })
      )
      const actualizado = toFront(resp.producto || resp)
      const note = delta > 0 ? 'Compra a proveedor' : 'Entrega de pedido'

      setProducts((ps) =>
        ps.map((p) =>
          p.id === id
            ? {
                ...actualizado,
                history: [entry(delta > 0 ? 'entrada' : 'salida', Math.abs(delta), note), ...p.history].slice(0, 30),
              }
            : p
        )
      )
    },
    [products]
  )

  const reset = useCallback(() => cargar(), [cargar])

  return (
    <Ctx.Provider value={{ products, loading, add, update, remove, move, reset }}>
      {children}
    </Ctx.Provider>
  )
}

export const useInventory = () => useContext(Ctx)

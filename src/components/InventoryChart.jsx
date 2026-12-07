import { useMemo } from 'react'

const COLORS = ['#ec4899', '#facc15', '#38bdf8', '#a78bfa', '#34d399', '#fb7185']

export default function InventoryChart({ products = [] }) {
  const stats = useMemo(() => {
    const map = new Map()
    for (const p of products) {
      const cat = p.category || 'Sin categoría'
      const current = map.get(cat) || { category: cat, units: 0, count: 0 }
      current.units += Number(p.stock || 0)
      current.count += 1
      map.set(cat, current)
    }

    const items = Array.from(map.values())
    const totalUnits = items.reduce((acc, item) => acc + item.units, 0)

    let acumulado = 0
    return {
      totalUnits,
      slices: items.map((item, index) => {
        const value = totalUnits > 0 ? item.units : item.count
        const baseTotal = totalUnits > 0 ? totalUnits : Math.max(1, products.length)
        const percent = Math.round((value / baseTotal) * 100)
        const startAngle = acumulado * 360
        const sweep = (value / baseTotal) * 360
        acumulado += value / baseTotal

        return {
          ...item,
          value,
          percent,
          startAngle,
          sweep,
          color: COLORS[index % COLORS.length],
        }
      }),
    }
  }, [products])

  if (!products.length) return null

  const polarToCartesian = (cx, cy, r, angleDeg) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    }
  }

  const createSlicePath = (cx, cy, r, startAngle, sweepAngle) => {
    if (sweepAngle >= 359.9) {
      return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
    }
    const start = polarToCartesian(cx, cy, r, startAngle + sweepAngle)
    const end = polarToCartesian(cx, cy, r, startAngle)
    const largeArc = sweepAngle > 180 ? 1 : 0
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`
  }

  return (
    <div
      style={{
        marginTop: 20,
        padding: 18,
        borderRadius: 16,
        background: 'rgba(255, 255, 255, 0.04)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Distribución por categoría</h2>
        <span style={{ fontSize: '0.85rem', opacity: 0.75 }}>
          Total de unidades: {stats.totalUnits}
        </span>
      </div>

      <div
        style={{
          marginTop: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          flexWrap: 'wrap',
        }}
      >
        <svg width="160" height="160" viewBox="0 0 160 160" aria-label="Gráfico de pastel por categoría">
          {stats.slices.map((slice) => (
            <path
              key={slice.category}
              d={createSlicePath(80, 80, 70, slice.startAngle, slice.sweep)}
              fill={slice.color}
              stroke="rgba(15, 12, 35, 0.7)"
              strokeWidth="1.5"
            />
          ))}
        </svg>

        <div style={{ display: 'grid', gap: 10, flex: 1, minWidth: 200 }}>
          {stats.slices.map((slice) => (
            <div key={slice.category} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: slice.color,
                    display: 'inline-block',
                  }}
                />
                <strong>{slice.category}</strong>
              </div>
              <span style={{ fontSize: '0.9rem' }}>
                {slice.units} {slice.units === 1 ? 'unidad' : 'unidades'} ({slice.percent}%)
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { getStatus, money } from '../data'

export function generarReporteInventarioPDF(products = [], filtros = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const fechaHoy = new Date().toLocaleString('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  const totalCatalogo = products.length
  const stockBajo = products.filter((p) => getStatus(p)[1] === 'low').length
  const agotados = products.filter((p) => getStatus(p)[1] === 'out').length
  const valorTotal = products.reduce((acc, p) => acc + Number(p.stock || 0) * Number(p.price || 0), 0)

  // Encabezado
  doc.setFontSize(18)
  doc.setTextColor(30, 27, 75)
  doc.text('SGI-Peluches — Reporte de Inventario', 14, 18)

  doc.setFontSize(10)
  doc.setTextColor(90, 90, 110)
  doc.text(`Generado: ${fechaHoy}`, 14, 25)

  const resumenFiltros = []
  if (filtros.q) resumenFiltros.push(`Búsqueda: "${filtros.q}"`)
  if (filtros.status && filtros.status !== 'todos') resumenFiltros.push(`Estado: ${filtros.status}`)
  if (filtros.category && filtros.category !== 'todas') resumenFiltros.push(`Categoría: ${filtros.category}`)
  if (resumenFiltros.length > 0) {
    doc.text(`Filtros aplicados: ${resumenFiltros.join(' | ')}`, 14, 31)
  }

  const yResumen = resumenFiltros.length > 0 ? 39 : 33
  doc.setFontSize(11)
  doc.setTextColor(20, 20, 30)
  doc.text(
    `Productos: ${totalCatalogo}   |   Stock bajo: ${stockBajo}   |   Agotados: ${agotados}   |   Valor total: ${money(valorTotal)}`,
    14,
    yResumen
  )

const filas = products.map((p) => {
      const [estadoLabel] = getStatus(p)
      return [
        p.sku,
        p.name,
        p.category,
        `${p.stock} / mín. ${p.min}`,
        money(p.price),
        estadoLabel,
      ]
    })

  autoTable(doc, {
    startY: yResumen + 6,
    head: [['SKU', 'Nombre', 'Categoría', 'Stock', 'Precio', 'Estado']],
    body: filas,
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [79, 70, 229], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 245, 255] },
  })

  const nombreArchivo = `reporte-peluches-${new Date().toISOString().slice(0, 10)}.pdf`
  doc.save(nombreArchivo)
}
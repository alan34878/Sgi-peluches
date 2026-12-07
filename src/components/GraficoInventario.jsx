import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function GraficoInventario({ productos = [] }) {
  const porCategoria = Object.values(
    productos.reduce((acc, item) => {
      const cat = item.categoria || 'Sin categoria';
      if (!acc[cat]) acc[cat] = { categoria: cat, stockTotal: 0 };
      acc[cat].stockTotal += Number(item.stock) || 0;
      return acc;
    }, {})
  );

  return (
    <div style={{ width: '100%', height: 300 }}>
      <h3>Stock de peluches por categoria</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={porCategoria}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="categoria" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="stockTotal" name="Unidades en stock" fill="#6366f1" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
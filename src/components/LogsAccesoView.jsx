import { useEffect, useState } from 'react';
import { authService } from '../services/api';

export default function LogsAccesoView() {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    authService
      .logs()
      .then(({ data }) => setLogs(data))
      .catch((err) => setError(err.response?.data?.mensaje || 'No autorizado para ver logs'));
  }, []);

  if (error) return <p style={{ color: '#b91c1c' }}>{error}</p>;

  return (
    <div style={{ overflowX: 'auto' }}>
      <h3>Log de accesos</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>Usuario</th>
            <th>IP</th>
            <th>Evento</th>
            <th>Navegador</th>
            <th>Fecha y hora</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <td>{log.usuarioEmail}</td>
              <td>{log.ip}</td>
              <td>{log.evento}</td>
              <td style={{ maxWidth: 260, wordBreak: 'break-word' }}>{log.navegador}</td>
              <td>{new Date(log.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
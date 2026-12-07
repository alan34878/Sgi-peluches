import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const esRutaAuthPublica =
      url.includes('/auth/login') ||
      url.includes('/auth/registro') ||
      url.includes('/auth/recuperar') ||
      url.includes('/auth/restablecer');

    if (error.response?.status === 401 && !esRutaAuthPublica) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.dispatchEvent(new Event('auth-change'));
    }

    return Promise.reject(error);
  }
);

export const productosService = {
  listar: (incluirInactivos = false) =>
    api.get('/productos', { params: { inactivos: incluirInactivos } }),
  crear: (data) => api.post('/productos', data),
  actualizar: (id, data) => api.put(`/productos/${id}`, data),
  eliminarLogico: (id) => api.delete(`/productos/${id}`),
};

export const authService = {
  registro: (data) => api.post('/auth/registro', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  recuperar: (email) => api.post('/auth/recuperar', { email }),
  restablecer: (data) => api.post('/auth/restablecer', data),
  logs: () => api.get('/auth/logs'),
};

export async function cerrarSesionConLog() {
  try {
    await authService.logout();
  } catch {
    // Si el token ya venció o no hay conexión, limpiamos la sesión local igual
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.dispatchEvent(new Event('auth-change'));
  }
}

export default api;
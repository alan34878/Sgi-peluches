import { useEffect, useState } from 'react';
import { authService } from '../services/api';
import { calcularFortaleza } from '../utils/passwordStrength';

function generarRetoCaptcha() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 8) + 1;
  return { pregunta: `${a} + ${b}`, respuestaEsperada: a + b };
}

export default function LoginView({ onLoginSuccess }) {
  const [modo, setModo] = useState('login');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState(generarRetoCaptcha);
  const [captchaInput, setCaptchaInput] = useState('');
  const [codigoRecuperacion, setCodigoRecuperacion] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const fortaleza = calcularFortaleza(modo === 'restablecer' ? nuevaPassword : password);

  useEffect(() => {
    setError('');
    setMensaje('');
    setCaptchaInput('');
  }, [modo]);

  const refrescarCaptcha = () => {
    setCaptcha(generarRetoCaptcha());
    setCaptchaInput('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);
    try {
      const { data } = await authService.login({
        email: email.trim(),
        password,
        captchaRespuesta: Number(captchaInput),
        captchaEsperado: captcha.respuestaEsperada,
      });
      if (data.token) localStorage.setItem('token', data.token);
      if (data.usuario) localStorage.setItem('usuario', JSON.stringify(data.usuario));
      window.dispatchEvent(new Event('auth-change'));
      onLoginSuccess?.(data.usuario);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al iniciar sesión');
      refrescarCaptcha();
    } finally {
      setCargando(false);
    }
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (fortaleza.nivel === 'debil') {
      setError('Elige una contraseña intermedia o fuerte antes de registrarte.');
      return;
    }
    setCargando(true);
    try {
      const { data } = await authService.registro({
        nombre: nombre.trim(),
        email: email.trim(),
        password,
        rol: 'operador',
      });
      setMensaje(`${data.mensaje} (Fortaleza: ${data.fortaleza}). Ahora puedes iniciar sesión.`);
      setPassword('');
      setModo('login');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar');
    } finally {
      setCargando(false);
    }
  };

  const handleRecuperar = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setCargando(true);
    try {
      const { data } = await authService.recuperar(email.trim());
      setMensaje(data.mensaje);
      setCodigoRecuperacion('');
      setModo('restablecer');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al solicitar recuperación');
    } finally {
      setCargando(false);
    }
  };

  const handleRestablecer = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (fortaleza.nivel === 'debil') {
      setError('Elige una contraseña intermedia o fuerte.');
      return;
    }
    setCargando(true);
    try {
      const { data } = await authService.restablecer({
        email: email.trim(),
        codigo: codigoRecuperacion.trim(),
        nuevaPassword,
      });
      setMensaje(`${data.mensaje}. Ya puedes iniciar sesión.`);
      setCodigoRecuperacion('');
      setNuevaPassword('');
      setModo('login');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al restablecer contraseña');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="auth-card" style={{ maxWidth: 420, margin: '2rem auto', padding: '1.5rem' }}>
      <h2>Sistema de Peluches</h2>

      {mensaje && <p style={{ color: '#15803d' }}>{mensaje}</p>}
      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      {modo === 'login' && (
        <form onSubmit={handleLogin}>
          <div>
            <label>Correo</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label>Contraseña</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label>CAPTCHA: ¿Cuánto es {captcha.pregunta}?</label>
            <input type="number" required value={captchaInput} onChange={(e) => setCaptchaInput(e.target.value)} />
          </div>
          <button type="submit" disabled={cargando}>
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setModo('registro')}>Registrarse</button>
            <button type="button" onClick={() => setModo('recuperar')}>Olvidé mi contraseña</button>
          </div>
        </form>
      )}

      {modo === 'registro' && (
        <form onSubmit={handleRegistro}>
          <div>
            <label>Nombre</label>
            <input type="text" required value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </div>
          <div>
            <label>Correo</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label>Contraseña</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            {password && (
              <div>
                <small>{fortaleza.etiqueta}</small>
                <div style={{ height: 6, width: `${fortaleza.porcentaje}%`, background: '#4f46e5' }} />
              </div>
            )}
          </div>
          <button type="submit" disabled={cargando}>Crear cuenta</button>
          <button type="button" onClick={() => setModo('login')}>Volver al login</button>
        </form>
      )}

      {modo === 'recuperar' && (
        <form onSubmit={handleRecuperar}>
          <div>
            <label>Correo registrado</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="submit" disabled={cargando}>Enviar código</button>
            <button type="button" onClick={() => setModo('restablecer')}>Ya tengo código</button>
            <button type="button" onClick={() => setModo('login')}>Volver</button>
          </div>
        </form>
      )}

      {modo === 'restablecer' && (
        <form onSubmit={handleRestablecer}>
          <div>
            <label>Correo registrado</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label>Código de 6 dígitos</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={codigoRecuperacion}
              onChange={(e) => setCodigoRecuperacion(e.target.value)}
            />
          </div>
          <div>
            <label>Nueva contraseña</label>
            <input type="password" required value={nuevaPassword} onChange={(e) => setNuevaPassword(e.target.value)} />
            {nuevaPassword && <small>{fortaleza.etiqueta}</small>}
          </div>
          <button type="submit" disabled={cargando}>Guardar nueva contraseña</button>
          <button type="button" onClick={() => setModo('login')}>Cancelar</button>
        </form>
      )}
    </div>
  );
}
import LogAcceso from '../modelos/LogAcceso.js';

export const evaluarFortalezaPassword = (password = '') => {
  let puntos = 0;
  if (password.length >= 8) puntos++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) puntos++;
  if (/\d/.test(password)) puntos++;
  if (/[^A-Za-z0-9]/.test(password)) puntos++;

  if (puntos <= 1 || password.length < 6) return 'debil';
  if (puntos <= 3) return 'intermedia';
  return 'fuerte';
};

export const obtenerIpCliente = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).split(',')[0].trim();
  }
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'desconocida';
};

export const registrarLogAcceso = async ({ req, usuarioEmail, evento }) => {
  try {
    await LogAcceso.create({
      usuarioEmail: String(usuarioEmail || 'anonimo').slice(0, 150),
      ip: String(obtenerIpCliente(req) || 'desconocida').slice(0, 64),
      evento,
      navegador: String(req.headers['user-agent'] || 'desconocido').slice(0, 255),
    });
  } catch (err) {
    console.error('Error registrando log de acceso:', err.message);
  }
};

export const validarCaptcha = ({ captchaRespuesta, captchaEsperado }) => {
  if (captchaRespuesta === undefined || captchaEsperado === undefined) return false;
  return Number(captchaRespuesta) === Number(captchaEsperado);
};
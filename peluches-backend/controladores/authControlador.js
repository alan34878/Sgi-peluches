import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Usuario from '../modelos/Usuario.js';
import LogAcceso from '../modelos/LogAcceso.js';
import { enviarCodigoRecuperacion } from '../utils/correo.js';
import {
  evaluarFortalezaPassword,
  registrarLogAcceso,
  validarCaptcha,
} from '../utils/seguridad.js';

const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 15;
const JWT_SECRET = process.env.JWT_SECRET || 'secreto_super_seguro';

export const registro = async (req, res) => {
  try {
    const { nombre, email, password, rol } = req.body;
    const emailNormalizado = email.trim().toLowerCase();

    const existe = await Usuario.findOne({ where: { email: emailNormalizado } });
    if (existe) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    const fortaleza = evaluarFortalezaPassword(password);
    if (fortaleza === 'debil') {
      return res.status(400).json({
        mensaje: 'La contraseña es débil. Usa al menos 8 caracteres, mayúsculas, números o símbolos.',
        fortaleza,
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const rolSeguro = rol === 'admin' ? 'admin' : 'operador';

    const usuario = await Usuario.create({
      nombre: nombre.trim(),
      email: emailNormalizado,
      passwordHash,
      rol: rolSeguro,
    });

    await registrarLogAcceso({
      req,
      usuarioEmail: usuario.email,
      evento: 'REGISTRO_OK',
    });

    res.status(201).json({
      mensaje: 'Usuario registrado correctamente',
      fortaleza,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al registrar usuario', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, captchaRespuesta, captchaEsperado } = req.body;
    const emailNormalizado = (email || '').trim().toLowerCase();

    if (!validarCaptcha({ captchaRespuesta, captchaEsperado })) {
      await registrarLogAcceso({
        req,
        usuarioEmail: emailNormalizado,
        evento: 'LOGIN_FAIL',
      });
      return res.status(400).json({ mensaje: 'Verificación CAPTCHA incorrecta' });
    }

    const usuario = await Usuario.findOne({ where: { email: emailNormalizado } });
    if (!usuario) {
      await registrarLogAcceso({
        req,
        usuarioEmail: emailNormalizado,
        evento: 'LOGIN_FAIL',
      });
      return res.status(401).json({ mensaje: 'Credenciales invalidas' });
    }

    if (usuario.bloqueadoHasta && new Date() < new Date(usuario.bloqueadoHasta)) {
      await registrarLogAcceso({
        req,
        usuarioEmail: usuario.email,
        evento: 'CUENTA_BLOQUEADA',
      });
      return res.status(423).json({
        mensaje: 'Cuenta bloqueada por exceder 3 intentos fallidos.',
        bloqueadoHasta: usuario.bloqueadoHasta,
      });
    }

    const passwordValido = await bcrypt.compare(password, usuario.passwordHash);
    if (!passwordValido) {
      const nuevosIntentos = usuario.intentosFallidos + 1;
      const updates = { intentosFallidos: nuevosIntentos };

      if (nuevosIntentos >= MAX_INTENTOS) {
        updates.bloqueadoHasta = new Date(Date.now() + MINUTOS_BLOQUEO * 60 * 1000);
        await usuario.update(updates);
        await registrarLogAcceso({
          req,
          usuarioEmail: usuario.email,
          evento: 'CUENTA_BLOQUEADA',
        });
        return res.status(423).json({
          mensaje: `Has alcanzado los ${MAX_INTENTOS} intentos fallidos. Cuenta bloqueada por ${MINUTOS_BLOQUEO} minutos.`,
          bloqueadoHasta: updates.bloqueadoHasta,
        });
      }

      await usuario.update(updates);
      await registrarLogAcceso({
        req,
        usuarioEmail: usuario.email,
        evento: 'LOGIN_FAIL',
      });
      return res.status(401).json({
        mensaje: `Credenciales inválidas. Intentos restantes antes del bloqueo: ${MAX_INTENTOS - nuevosIntentos}`,
      });
    }

    await usuario.update({ intentosFallidos: 0, bloqueadoHasta: null });
    await registrarLogAcceso({
      req,
      usuarioEmail: usuario.email,
      evento: 'LOGIN_OK',
    });

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, nombre: usuario.nombre, rol: usuario.rol },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error en el inicio de sesión', error: error.message });
  }
};

export const solicitarRecuperacion = async (req, res) => {
  try {
    const emailNormalizado = (req.body.email || '').trim().toLowerCase();
    const usuario = await Usuario.findOne({ where: { email: emailNormalizado } });

    if (usuario) {
      const codigoPlano = crypto.randomInt(100000, 999999).toString();
      const codigoHash = crypto.createHash('sha256').update(codigoPlano).digest('hex');

      await usuario.update({
        resetToken: codigoHash,
        resetExpira: new Date(Date.now() + 15 * 60 * 1000), // 15 minutos
      });

      await enviarCodigoRecuperacion({
        to: usuario.email,
        nombre: usuario.nombre,
        codigo: codigoPlano,
      });

      await registrarLogAcceso({
        req,
        usuarioEmail: usuario.email,
        evento: 'RECUPERAR_SOLICITADO',
      });
    }

    res.json({
      mensaje: 'Si el correo está registrado, hemos enviado un código de 6 dígitos válido por 15 minutos.',
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al solicitar recuperación', error: error.message });
  }
};

export const restablecerPassword = async (req, res) => {
  try {
    const emailNormalizado = (req.body.email || '').trim().toLowerCase();
    const codigoIngresado = String(req.body.codigo || req.body.token || '').trim();
    const { nuevaPassword } = req.body;

    if (!emailNormalizado || !codigoIngresado || !nuevaPassword) {
      return res.status(400).json({
        mensaje: 'Debes ingresar el correo, el código de 6 dígitos y la nueva contraseña.',
      });
    }

    const fortaleza = evaluarFortalezaPassword(nuevaPassword);
    if (fortaleza === 'debil') {
      return res.status(400).json({
        mensaje: 'La nueva contraseña es débil.',
        fortaleza,
      });
    }

    const codigoHash = crypto.createHash('sha256').update(codigoIngresado).digest('hex');
    const usuario = await Usuario.findOne({ where: { email: emailNormalizado } });

    if (
      !usuario ||
      !usuario.resetToken ||
      usuario.resetToken !== codigoHash ||
      !usuario.resetExpira ||
      new Date() > new Date(usuario.resetExpira)
    ) {
      return res.status(400).json({ mensaje: 'Código inválido o expirado' });
    }

    const passwordHash = await bcrypt.hash(nuevaPassword, 10);
    await usuario.update({
      passwordHash,
      resetToken: null,
      resetExpira: null,
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });

    await registrarLogAcceso({
      req,
      usuarioEmail: usuario.email,
      evento: 'PASSWORD_RESET_OK',
    });

    res.json({ mensaje: 'Contraseña actualizada correctamente' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al restablecer contraseña', error: error.message });
  }
};

export const listarLogsAcceso = async (req, res) => {
  try {
    const logs = await LogAcceso.findAll({
      order: [['createdAt', 'DESC']],
      limit: 100,
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener logs de acceso', error: error.message });
  }
};

export const logout = async (req, res) => {
  try {
    await registrarLogAcceso({
      req,
      usuarioEmail: req.usuario?.email || 'desconocido',
      evento: 'LOGOUT',
    });

    res.json({ mensaje: 'Salida registrada correctamente' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al registrar salida', error: error.message });
  }
};
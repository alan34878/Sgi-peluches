import nodemailer from 'nodemailer';

function tieneCredencialesReales() {
  const user = (process.env.EMAIL_USER || '').trim();
  const pass = (process.env.EMAIL_PASS || '').trim();
  if (!user || !pass) return false;
  if (user.includes('tu_correo') || pass.includes('tu_clave')) return false;
  return true;
}

function crearTransportador() {
  if (!tieneCredencialesReales()) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

export async function enviarCodigoRecuperacion({ to, nombre, codigo }) {
  const transporter = crearTransportador();

  if (!transporter) {
    console.log(`[DEV - SIN SMTP] Código de recuperación para ${to}: ${codigo}`);
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject: 'Código de recuperación — SGI-Peluches',
      text: `Hola ${nombre || 'usuario'}, tu código de recuperación es: ${codigo}. Vence en 15 minutos.`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.5;">
          <h2>Recuperación de contraseña — SGI-Peluches</h2>
          <p>Hola <strong>${nombre || 'usuario'}</strong>,</p>
          <p>Tu código de verificación de 6 dígitos es:</p>
          <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${codigo}</p>
          <p>Este código vence en <strong>15 minutos</strong>. Si no lo solicitaste, ignora este mensaje.</p>
        </div>
      `,
    });
  } catch (error) {
    console.error('[SMTP ERROR - FALLBACK CONSOLA]:', error.message);
    console.log(`[DEV FALLBACK] Código de recuperación para ${to}: ${codigo}`);
  }
}
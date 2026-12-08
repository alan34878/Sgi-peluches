function tieneResendConfigurado() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return false;
  if (apiKey.includes('tu_api_key')) return false;
  return true;
}

export async function enviarCodigoRecuperacion({ to, nombre, codigo }) {
  const saludoNombre = nombre || 'usuario';
  const textoPlano = `Hola ${saludoNombre}, tu código de recuperación es: ${codigo}. Vence en 15 minutos.`;
  const htmlCorreo = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5;">
      <h2>Recuperación de contraseña — SGI-Peluches</h2>
      <p>Hola <strong>${saludoNombre}</strong>,</p>
      <p>Tu código de verificación de 6 dígitos es:</p>
      <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${codigo}</p>
      <p>Este código vence en <strong>15 minutos</strong>. Si no lo solicitaste, ignora este mensaje.</p>
    </div>
  `;

  if (!tieneResendConfigurado()) {
    console.log(`[DEV - SIN RESEND_API_KEY] Código de recuperación para ${to}: ${codigo}`);
    return;
  }

  const from = (process.env.RESEND_FROM || process.env.MAIL_FROM || 'onboarding@resend.dev').trim();

  try {
    const respuesta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: 'Código de recuperación — SGI-Peluches',
        text: textoPlano,
        html: htmlCorreo,
      }),
    });

    if (!respuesta.ok) {
      const detalle = await respuesta.text();
      throw new Error(`Resend HTTP ${respuesta.status}: ${detalle}`);
    }
  } catch (error) {
    console.error('[RESEND ERROR - FALLBACK CONSOLA]:', error.message);
    console.log(`[DEV FALLBACK] Código de recuperación para ${to}: ${codigo}`);
  }
}

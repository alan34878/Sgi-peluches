export function calcularFortaleza(password = '') {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (!password) return { nivel: 'ninguna', etiqueta: '', porcentaje: 0 };
  if (score <= 1 || password.length < 6) {
    return { nivel: 'debil', etiqueta: 'Contrasena debil', porcentaje: 33 };
  }
  if (score <= 3) {
    return { nivel: 'intermedia', etiqueta: 'Contrasena intermedia', porcentaje: 66 };
  }
  return { nivel: 'fuerte', etiqueta: 'Contrasena fuerte', porcentaje: 100 };
}
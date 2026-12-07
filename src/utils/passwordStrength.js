export function calcularFortaleza(password = '') {
  if (!password) {
    return { nivel: 'debil', etiqueta: 'Débil', porcentaje: 0 }
  }

  let puntaje = 0
  if (password.length >= 6) puntaje += 1
  if (password.length >= 10) puntaje += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) puntaje += 1
  if (/\d/.test(password)) puntaje += 1
  if (/[^A-Za-z0-9]/.test(password)) puntaje += 1

  if (puntaje <= 2) {
    return { nivel: 'debil', etiqueta: 'Contraseña débil', porcentaje: 33 }
  }
  if (puntaje <= 3) {
    return { nivel: 'media', etiqueta: 'Contraseña intermedia', porcentaje: 66 }
  }
  return { nivel: 'fuerte', etiqueta: 'Contraseña fuerte', porcentaje: 100 }
}
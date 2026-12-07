import { useEffect, useState } from 'react'
import Button from './Button'
import LoginView from './LoginView'
import { authService } from '../services/api'

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('usuario')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function Header({ route, isAdmin, user: propUser, onLoginSuccess, onLogout }) {
  const [small, setSmall] = useState(false)
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const [showModal, setShowModal] = useState(false)
  const [user, setUser] = useState(() => propUser || getStoredUser())

  useEffect(() => {
    if (propUser !== undefined) setUser(propUser)
  }, [propUser])

  useEffect(() => {
    const syncAuth = () => setUser(getStoredUser())
    window.addEventListener('auth-change', syncAuth)
    window.addEventListener('storage', syncAuth)
    return () => {
      window.removeEventListener('auth-change', syncAuth)
      window.removeEventListener('storage', syncAuth)
    }
  }, [])

  const hasSession = Boolean(user || isAdmin)
  const effectiveAdmin = Boolean(isAdmin || user?.rol === 'admin')

  const LINKS = [
    ['inicio', 'Inicio'],
    ['modulos', 'Módulos'],
    ...(hasSession ? [['inventario', 'Inventario']] : []),
    ['equipo', 'Equipo'],
    ['contacto', 'Contacto'],
  ]

  useEffect(() => {
    const f = () => setSmall(window.scrollY > 30)
    f()
    window.addEventListener('scroll', f)
    return () => window.removeEventListener('scroll', f)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  useEffect(() => setOpen(false), [route])

  const handleLoginDone = (loggedUser) => {
    setUser(loggedUser || getStoredUser())
    setShowModal(false)
    onLoginSuccess?.(loggedUser)
  }

  const handleLogoutClick = async () => {
    try {
      await authService.logout()
    } catch {
      
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
      setUser(null)
      window.dispatchEvent(new Event('auth-change'))
      onLogout?.()
    }
  }

  return (
    <>
      <header className={small ? 'small' : ''}>
        <div className="bar">
          <a className="logo" href="#inicio"><i>🧸</i>SGI-Peluches</a>
          <nav className={open ? 'open' : ''}>
            {LINKS.map(([id, label]) => (
              <a key={id} href={`#${id}`} className={route === id ? 'on' : ''}>{label}</a>
            ))}
          </nav>

          <div className="tools">
            {hasSession ? (
              <>
                <span className="badge" style={{ fontSize: '0.8rem' }}>
                  {user?.nombre || user?.email || 'Usuario'} ({effectiveAdmin ? 'admin' : user?.rol || 'operador'})
                </span>
                <Button size="sm" variant="danger" onClick={handleLogoutClick}>
                  Cerrar sesión
                </Button>
              </>
            ) : (
              <Button size="sm" variant="mint" onClick={() => setShowModal(true)}>
                🔐 Admin
              </Button>
            )}

            <Button size="sm" variant="alt" aria-label="Cambiar tema" onClick={() => setDark((d) => !d)}>
              {dark ? '☀️' : '🌙'}
            </Button>

            <Button plain className={'burger' + (open ? ' open' : '')} aria-label="Abrir menú" onClick={() => setOpen((o) => !o)}>
              ☰
            </Button>
          </div>
        </div>
      </header>

      {showModal && (
        <div className="overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px' }}>
            <button className="x" onClick={() => setShowModal(false)} aria-label="Cerrar">✕</button>
            <LoginView onLoginSuccess={handleLoginDone} />
          </div>
        </div>
      )}
    </>
  )
}
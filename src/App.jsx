import { useEffect, useState } from 'react'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Modulos from './pages/Modulos'
import Inventario from './pages/Inventario'
import Equipo from './pages/Equipo'
import Contacto from './pages/Contacto'
import useHashRoute from './hooks/useHashRoute'
import useToast from './hooks/useToast'
import { authService } from './services/api'

const getStoredSession = () => {
  try {
    const token = localStorage.getItem('token')
    const rawUser = localStorage.getItem('usuario')
    if (!token || !rawUser) return null
    return JSON.parse(rawUser)
  } catch {
    return null
  }
}

export default function App() {
  const route = useHashRoute()
  const { msg, on, toast } = useToast()

  const [user, setUser] = useState(getStoredSession)

  useEffect(() => {
    const syncSession = () => setUser(getStoredSession())
    window.addEventListener('auth-change', syncSession)
    window.addEventListener('storage', syncSession)
    return () => {
      window.removeEventListener('auth-change', syncSession)
      window.removeEventListener('storage', syncSession)
    }
  }, [])

  const hasSession = Boolean(user)
  const isAdmin = user?.rol === 'admin'

  const handleLoginSuccess = (loggedUser) => {
    const resolvedUser = loggedUser || getStoredSession()
    setUser(resolvedUser)
    const rolLabel = resolvedUser?.rol === 'admin' ? 'Administrador' : 'Operador'
    toast(`¡Bienvenido ${resolvedUser?.nombre || rolLabel}! Acceso concedido 🔓`)
  }

  const handleLogout = async () => {
    try {
      await authService.logout()
    } catch {
      // Si el token ya expiró o no hay conexión, cerramos la sesión local de todas formas
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
      setUser(null)
      window.dispatchEvent(new Event('auth-change'))
      toast('Sesión cerrada 🔒')
      if (location.hash === '#inventario') {
        location.hash = '#inicio'
      }
    }
  }

  return (
    <>
      <Header
        route={route}
        isAdmin={isAdmin}
        user={user}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
      />
      <main>
        {route === 'inicio' && <Home key="inicio" toast={toast} />}
        {route === 'modulos' && <Modulos key="modulos" />}

        {route === 'inventario' && (
          hasSession ? (
            <Inventario key="inventario" toast={toast} isAdmin={isAdmin} user={user} />
          ) : (
            <section className="page show" style={{ textAlign: 'center', padding: '80px 20px' }}>
              <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🔒</div>
              <h1>Acceso Restringido</h1>
              <p style={{ margin: '14px auto 24px' }}>
                Debes iniciar sesión desde la barra superior para acceder al inventario.
              </p>
            </section>
          )
        )}

        {route === 'equipo' && <Equipo key="equipo" />}
        {route === 'contacto' && <Contacto key="contacto" toast={toast} />}
      </main>
      <Footer />
      <div className={'toast' + (on ? ' on' : '')} role="status">{msg}</div>
    </>
  )
}
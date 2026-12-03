import { createContext, useContext, useState, useEffect } from 'react'
import api, { tokenStore } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // undefined = still checking the saved token; null = signed out
  const [user, setUser] = useState(() => (tokenStore.get() ? undefined : null))

  useEffect(() => {
    if (!tokenStore.get()) return
    api.get('/api/auth/me')
      .then(res => setUser(res.data.user))
      .catch(() => { tokenStore.clear(); setUser(null) })
  }, [])

  const signIn = data => {
    tokenStore.set(data.token)
    setUser(data.user)
    return data.user
  }

  const login = async (email, password) => signIn((await api.post('/api/auth/login', { email, password })).data)
  const register = async (username, email, password) =>
    signIn((await api.post('/api/auth/register', { username, email, password })).data)
  const logout = () => { tokenStore.clear(); setUser(null) }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}

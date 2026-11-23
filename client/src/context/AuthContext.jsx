import { createContext, useContext, useState, useEffect } from 'react'
import api, { tokenStore } from '../api'

const AuthContext = createContext(null)

function toIdSet(arr = []) {
  return new Set(arr.map(id => id?.toString()).filter(Boolean))
}

export function AuthProvider({ children }) {
  // undefined = still checking the saved token; null = signed out
  const [user, setUser]                   = useState(() => (tokenStore.get() ? undefined : null))
  const [triedSnacks, setTriedSnacks]     = useState(new Set())
  const [wantToTrySnacks, setWantToTry]   = useState(new Set())

  const loadUser = (u) => {
    setUser(u)
    setTriedSnacks(toIdSet(u?.triedSnacks))
    setWantToTry(toIdSet(u?.wantToTrySnacks))
  }

  useEffect(() => {
    if (!tokenStore.get()) return
    api.get('/api/auth/me')
      .then(res => loadUser(res.data.user))
      .catch(() => { tokenStore.clear(); loadUser(null) })
  }, [])

  const signIn = (data) => {
    tokenStore.set(data.token)
    loadUser(data.user)
    return data.user
  }

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password })
    return signIn(res.data)
  }

  const register = async (username, email, password) => {
    const res = await api.post('/api/auth/register', { username, email, password })
    return signIn(res.data)
  }

  const logout = async () => {
    tokenStore.clear()
    loadUser(null)
  }

  const toggleTried = async (snackId) => {
    const id = snackId.toString()
    if (triedSnacks.has(id)) {
      await api.post('/api/users/activity/untried', { snackId })
      setTriedSnacks(prev => { const s = new Set(prev); s.delete(id); return s })
    } else {
      await api.post('/api/users/activity/tried', { snackId })
      setTriedSnacks(prev => new Set([...prev, id]))
    }
  }

  const toggleWantToTry = async (snackId) => {
    const id = snackId.toString()
    if (wantToTrySnacks.has(id)) {
      await api.post('/api/users/activity/remove-want-to-try', { snackId })
      setWantToTry(prev => { const s = new Set(prev); s.delete(id); return s })
    } else {
      await api.post('/api/users/activity/want-to-try', { snackId })
      setWantToTry(prev => new Set([...prev, id]))
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      triedSnacks,
      wantToTrySnacks,
      toggleTried,
      toggleWantToTry,
      login,
      register,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

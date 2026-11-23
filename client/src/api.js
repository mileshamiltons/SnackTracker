import axios from 'axios'

// Where the login token is kept. localStorage for the web build for now;
// the Capacitor step swaps this for the iPhone Keychain.
const TOKEN_KEY = 'snacktracker_token'
export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: t => { try { localStorage.setItem(TOKEN_KEY, t) } catch { /* storage unavailable */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY) } catch { /* storage unavailable */ } }
}

// VITE_API_URL is empty in dev (the Vite proxy forwards /api) and set to the Vercel URL for the app build
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '' })

api.interceptors.request.use(config => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api

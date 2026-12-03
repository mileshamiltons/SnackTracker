import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Scan from './pages/Scan'
import NewSnack from './pages/NewSnack'
import Snack from './pages/Snack'
import MySnacks from './pages/MySnacks'
import Profile from './pages/Profile'
import AuthForm from './pages/AuthForm'

// Everything except login/sign up needs an account
function SignedIn() {
  const { user } = useAuth()
  if (user === undefined) return <div className="page center-page"><div className="spinner" aria-hidden="true" /></div>
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

function SignedOut() {
  const { user } = useAuth()
  if (user === undefined) return null
  return user ? <Navigate to="/" replace /> : <Outlet />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<SignedIn />}>
          <Route path="/" element={<Scan />} />
          <Route path="/new/:gtin" element={<NewSnack />} />
          <Route path="/snack/:gtin" element={<Snack />} />
          <Route path="/mine" element={<MySnacks />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route element={<SignedOut />}>
          <Route path="/login" element={<AuthForm mode="login" />} />
          <Route path="/register" element={<AuthForm mode="register" />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">SnackTracker</Link>
      <div className="navbar-links">
        <Link to="/search">Search</Link>
        {user && <Link to="/feed">Activity</Link>}
        {user?.isAdmin && <Link to="/admin" className="btn-admin">Admin</Link>}
        {user ? (
          <>
            <Link to={`/profile/${user.username}`}>{user.username}</Link>
            <button onClick={handleLogout} className="btn-ghost">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" className="btn-primary">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  )
}

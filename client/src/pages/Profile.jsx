import TabBar from '../components/TabBar'
import { useAuth } from '../context/AuthContext'

// Minimal for now. Social features (follows, feed) are hidden in v1.
export default function Profile() {
  const { user, logout } = useAuth()
  return (
    <div className="page-with-tabs">
      <div className="page stack">
        <h1 className="title">Profile</h1>
        <section className="card stack-xs">
          <p className="strong">{user.username}</p>
          <p className="small muted">{user.email}</p>
        </section>
        <button className="btn btn-outline" onClick={logout}>Log out</button>
      </div>
      <TabBar />
    </div>
  )
}

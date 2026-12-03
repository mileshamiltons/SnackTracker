import { NavLink } from 'react-router-dom'
import Icon from './Icon'

export default function TabBar({ dark = false }) {
  const cls = ({ isActive }) => `tab ${isActive ? 'active' : ''}`
  return (
    <nav className={`tabbar ${dark ? 'dark' : ''}`} aria-label="Tabs">
      <NavLink to="/mine" className={cls}><Icon name="list" />My snacks</NavLink>
      <NavLink to="/" end className={cls}><Icon name="scan" />Scan</NavLink>
      <NavLink to="/profile" className={cls}><Icon name="user" />Profile</NavLink>
    </nav>
  )
}

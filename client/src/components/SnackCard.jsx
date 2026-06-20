import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api'

export default function SnackCard({ snack }) {
  const { user, triedSnacks, wantToTrySnacks, toggleTried, toggleWantToTry } = useAuth()
  const [loading, setLoading] = useState({ tried: false, want: false })

  const snackId   = snack._id?.toString()
  const tried     = snackId ? triedSnacks.has(snackId)     : false
  const wantToTry = snackId ? wantToTrySnacks.has(snackId) : false

  const ensureSnackId = async () => {
    if (snack._id) return snack._id
    const res = await api.get(`/api/snacks/${snack.barcode}`)
    return res.data.snack._id
  }

  const handleTried = async e => {
    e.preventDefault()
    e.stopPropagation()
    if (!user || loading.tried) return
    setLoading(l => ({ ...l, tried: true }))
    try {
      const id = await ensureSnackId()
      await toggleTried(id)
    } finally {
      setLoading(l => ({ ...l, tried: false }))
    }
  }

  const handleWant = async e => {
    e.preventDefault()
    e.stopPropagation()
    if (!user || loading.want) return
    setLoading(l => ({ ...l, want: true }))
    try {
      const id = await ensureSnackId()
      await toggleWantToTry(id)
    } finally {
      setLoading(l => ({ ...l, want: false }))
    }
  }

  const isActive = tried || wantToTry

  return (
    <Link to={`/snack/${snack.barcode}`} className={`snack-card ${isActive ? 'snack-card--active' : ''}`}>
      {snack.imageUrl
        ? <img src={snack.imageUrl} alt={snack.name} />
        : <div className="no-image">No image</div>
      }
      <div className="snack-card-body">
        <h3>{snack.name}</h3>
        {snack.brand && <p className="brand">{snack.brand}</p>}
        {snack.averageRating > 0 && (
          <p className="calories">★ {snack.averageRating}</p>
        )}
      </div>
      {user && (
        <div className={`snack-card-actions ${isActive ? 'snack-card-actions--visible' : ''}`}>
          <button
            onClick={handleWant}
            className={`card-action-btn ${wantToTry ? 'active-bookmark' : ''}`}
            title={wantToTry ? 'Remove from list' : 'Want to Try'}
            disabled={loading.want}
          >
            🔖 <span>{wantToTry ? 'Listed' : 'Want to Try'}</span>
          </button>
          <button
            onClick={handleTried}
            className={`card-action-btn ${tried ? 'active-tried' : ''}`}
            title={tried ? 'Unmark as tried' : 'Mark as Tried'}
            disabled={loading.tried}
          >
            ✓ <span>{tried ? 'Tried!' : 'Tried'}</span>
          </button>
        </div>
      )}
    </Link>
  )
}

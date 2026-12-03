import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api'

export default function Admin() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab]         = useState('reviews')
  const [reviews, setReviews] = useState([])
  const [snacks, setSnacks]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user === null || (user && !user.isAdmin)) navigate('/')
  }, [user, navigate])

  useEffect(() => {
    if (!user?.isAdmin) return
    Promise.all([
      api.get('/api/admin/reviews'),
      api.get('/api/admin/snacks')
    ]).then(([r, s]) => {
      setReviews(r.data.reviews)
      setSnacks(s.data.snacks)
    }).finally(() => setLoading(false))
  }, [user])

  const deleteReview = async (id) => {
    if (!confirm('Delete this review?')) return
    await api.delete(`/api/admin/reviews/${id}`)
    setReviews(prev => prev.filter(r => r._id !== id))
  }

  const deleteSnack = async (id) => {
    if (!confirm('Delete this snack and all its reviews?')) return
    await api.delete(`/api/admin/snacks/${id}`)
    setSnacks(prev => prev.filter(s => s._id !== id))
  }

  if (loading || !user) return <p className="status">Loading...</p>

  return (
    <div className="admin-page">
      <h1>Admin Dashboard</h1>

      <div className="admin-tabs">
        <button
          className={tab === 'reviews' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setTab('reviews')}
        >
          Reviews ({reviews.length})
        </button>
        <button
          className={tab === 'snacks' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setTab('snacks')}
        >
          Snacks ({snacks.length})
        </button>
      </div>

      {tab === 'reviews' && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Snack</th>
              <th>Rating</th>
              <th>Review</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {reviews.map(r => (
              <tr key={r._id}>
                <td>{r.userId?.username || 'deleted'}</td>
                <td>{r.snackId?.name || 'deleted'}</td>
                <td>{r.rating}/5</td>
                <td className="review-preview">{r.reviewText?.slice(0, 80) || '—'}</td>
                <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                <td>
                  <button className="btn-danger" onClick={() => deleteReview(r._id)}>Delete</button>
                </td>
              </tr>
            ))}
            {reviews.length === 0 && <tr><td colSpan={6}>No reviews yet.</td></tr>}
          </tbody>
        </table>
      )}

      {tab === 'snacks' && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Brand</th>
              <th>Reviews</th>
              <th>Avg Rating</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {snacks.map(s => (
              <tr key={s._id}>
                <td>{s.name}</td>
                <td>{s.brand || '—'}</td>
                <td>{s.reviewCount}</td>
                <td>{s.averageRating || '—'}</td>
                <td>
                  <button className="btn-danger" onClick={() => deleteSnack(s._id)}>Delete</button>
                </td>
              </tr>
            ))}
            {snacks.length === 0 && <tr><td colSpan={5}>No snacks yet.</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  )
}

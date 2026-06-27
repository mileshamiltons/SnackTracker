import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

function Stars({ rating }) {
  return (
    <span className="stars">
      {[1,2,3,4,5].map(n => (
        <span key={n} className={n <= Math.round(rating) ? 'star filled' : 'star'}>★</span>
      ))}
    </span>
  )
}

export default function Profile() {
  const { username } = useParams()
  const { user: me } = useAuth()
  const [profile,  setProfile]  = useState(null)
  const [reviews,  setReviews]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState(null)
  const [following, setFollowing] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.get(`/api/users/${username}`)
      .then(res => {
        const u = res.data.user
        setProfile(u)
        if (me) setFollowing(u.followers.some(f => f === me.id || f?._id === me.id))
        return api.get(`/api/reviews/user/${u._id}`)
      })
      .then(res => setReviews(res.data.reviews))
      .catch(() => setError('User not found'))
      .finally(() => setLoading(false))
  }, [username, me])

  const toggleFollow = async () => {
    const route = following ? 'unfollow' : 'follow'
    await api.post(`/api/users/${profile._id}/${route}`)
    setFollowing(!following)
    setProfile(prev => ({
      ...prev,
      followers: following
        ? prev.followers.filter(id => id !== me.id)
        : [...prev.followers, me.id]
    }))
  }

  if (loading) return <div className="page"><p className="status">Loading...</p></div>
  if (error)   return <div className="page"><p className="status error">{error}</p></div>
  if (!profile) return null

  const isMe = me?.username === username
  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null

  return (
    <div className="page profile-page">
      <div className="profile-header">
        <div className="profile-avatar">{profile.username[0].toUpperCase()}</div>
        <div className="profile-info">
          <h1>{profile.username}</h1>
          <div className="profile-stats">
            <span><strong>{profile.followers.length}</strong> followers</span>
            <span><strong>{profile.following.length}</strong> following</span>
            <span><strong>{profile.triedSnacks.length}</strong> tried</span>
            {avgRating && <span><strong>{avgRating}★</strong> avg rating</span>}
          </div>
          {!isMe && me && (
            <button onClick={toggleFollow} className={following ? 'btn-secondary' : 'btn-primary'}>
              {following ? 'Unfollow' : 'Follow'}
            </button>
          )}
        </div>
      </div>

      {profile.triedSnacks.length > 0 && (
        <section className="profile-section">
          <h2>Tried</h2>
          <div className="snack-grid small">
            {profile.triedSnacks.map(snack => (
              <Link key={snack._id} to={`/snack/${snack.barcode}`} className="snack-card small">
                {snack.imageUrl
                  ? <img src={snack.imageUrl} alt={snack.name} />
                  : <div className="no-image">{snack.name[0]}</div>
                }
                <p>{snack.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {profile.wantToTrySnacks.length > 0 && (
        <section className="profile-section">
          <h2>Want to Try</h2>
          <div className="snack-grid small">
            {profile.wantToTrySnacks.map(snack => (
              <Link key={snack._id} to={`/snack/${snack.barcode}`} className="snack-card small">
                {snack.imageUrl
                  ? <img src={snack.imageUrl} alt={snack.name} />
                  : <div className="no-image">{snack.name[0]}</div>
                }
                <p>{snack.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="profile-section">
          <h2>Recent Reviews</h2>
          {reviews.map(review => (
            <div key={review._id} className="review-card">
              <div className="review-header">
                <Link to={`/snack/${review.snackId?.barcode}`} className="review-author">
                  {review.snackId?.name}
                </Link>
                <Stars rating={review.rating} />
              </div>
              {review.reviewText && <p className="review-text">{review.reviewText}</p>}
              <p className="review-date">{new Date(review.createdAt).toLocaleDateString()}</p>
            </div>
          ))}
        </section>
      )}

      {profile.triedSnacks.length === 0 && profile.wantToTrySnacks.length === 0 && reviews.length === 0 && (
        <p className="status">No snacks tracked yet.</p>
      )}
    </div>
  )
}

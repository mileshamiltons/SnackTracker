import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000)
  if (seconds < 60)   return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}

function Stars({ rating }) {
  return (
    <span className="stars">
      {[1,2,3,4,5].map(n => (
        <span key={n} className={n <= rating ? 'star filled' : 'star'}>★</span>
      ))}
    </span>
  )
}

function ActivityItem({ activity }) {
  const { userId: user, type, snackId: snack, reviewId: review, targetUserId: target } = activity

  const actionText = () => {
    if (type === 'tried')       return <><strong>tried</strong> <Link to={`/snack/${snack?.barcode}`}>{snack?.name}</Link></>
    if (type === 'want_to_try') return <><strong>wants to try</strong> <Link to={`/snack/${snack?.barcode}`}>{snack?.name}</Link></>
    if (type === 'follow')      return <><strong>followed</strong> <Link to={`/profile/${target?.username}`}>{target?.username}</Link></>
    if (type === 'review')      return (
      <>
        <strong>reviewed</strong> <Link to={`/snack/${snack?.barcode}`}>{snack?.name}</Link>
        {review && <Stars rating={review.rating} />}
      </>
    )
  }

  return (
    <div className="feed-item">
      <div className="feed-avatar">{user?.username?.[0]?.toUpperCase()}</div>
      <div className="feed-content">
        <p className="feed-text">
          <Link to={`/profile/${user?.username}`} className="feed-username">{user?.username}</Link>
          {' '}{actionText()}
        </p>
        {review?.reviewText && <p className="feed-review-text">"{review.reviewText}"</p>}
        <p className="feed-time">{timeAgo(activity.createdAt)}</p>
      </div>
      {snack?.imageUrl && (
        <Link to={`/snack/${snack.barcode}`} className="feed-snack-img">
          <img src={snack.imageUrl} alt={snack.name} />
        </Link>
      )}
    </div>
  )
}

export default function Feed() {
  const { user } = useAuth()
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    api.get('/api/feed')
      .then(res => setActivities(res.data.activities))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [user])

  if (!user) return (
    <div className="page">
      <p className="status"><Link to="/login">Log in</Link> to see your feed.</p>
    </div>
  )

  if (loading) return <div className="page"><p className="status">Loading...</p></div>

  return (
    <div className="page">
      <h1 className="feed-title">Activity</h1>
      {activities.length === 0
        ? <p className="status">Nothing yet — follow some users to see their activity here.</p>
        : activities.map(a => <ActivityItem key={a._id} activity={a} />)
      }
    </div>
  )
}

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

function NutritionRow({ label, value, unit }) {
  if (value == null) return null
  return (
    <tr>
      <td>{label}</td>
      <td>{Math.round(value * 10) / 10}{unit}</td>
    </tr>
  )
}

export default function SnackDetail() {
  const { barcode } = useParams()
  const { user } = useAuth()

  const [snack, setSnack] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activityStatus, setActivityStatus] = useState({ tried: false, wantToTry: false })

  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [reviewError, setReviewError] = useState(null)

  useEffect(() => {
    Promise.all([
      api.get(`/api/snacks/${barcode}`),
    ])
      .then(([snackRes]) => {
        const s = snackRes.data.snack
        setSnack(s)
        return api.get(`/api/reviews/snack/${s._id}`)
      })
      .then(res => setReviews(res.data.reviews))
      .catch(() => setError('Could not load snack.'))
      .finally(() => setLoading(false))
  }, [barcode])

  const markTried = async () => {
    if (!user) return
    await api.post('/api/users/activity/tried', { snackId: snack._id })
    setActivityStatus(s => ({ ...s, tried: true }))
  }

  const markWantToTry = async () => {
    if (!user) return
    await api.post('/api/users/activity/want-to-try', { snackId: snack._id })
    setActivityStatus(s => ({ ...s, wantToTry: true }))
  }

  const submitReview = async e => {
    e.preventDefault()
    setSubmitting(true)
    setReviewError(null)
    try {
      const res = await api.post('/api/reviews', { snackId: snack._id, rating, reviewText })
      setReviews(prev => [res.data.review, ...prev])
      setSnack(prev => ({
        ...prev,
        averageRating: res.data.review ? prev.averageRating : prev.averageRating,
      }))
      setReviewText('')
      setRating(5)
      // Refresh snack to get updated averageRating
      const updated = await api.get(`/api/snacks/${barcode}`)
      setSnack(updated.data.snack)
    } catch (err) {
      setReviewError(err.response?.data?.error || 'Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="page"><p className="status">Loading...</p></div>
  if (error)   return <div className="page"><p className="status error">{error}</p></div>
  if (!snack)  return null

  const hasReviewed = reviews.some(r => r.userId._id === user?.id || r.userId._id === user?._id)

  return (
    <div className="page snack-detail">
      <div className="snack-header">
        {snack.imageUrl && <img src={snack.imageUrl} alt={snack.name} className="snack-image" />}
        <div className="snack-meta">
          <h1>{snack.name}</h1>
          {snack.brand && <p className="brand">{snack.brand}</p>}
          {snack.reviewCount > 0 && (
            <div className="rating-row">
              <Stars rating={snack.averageRating} />
              <span>{snack.averageRating} ({snack.reviewCount} review{snack.reviewCount !== 1 ? 's' : ''})</span>
            </div>
          )}
          <div className="action-buttons">
            {user ? (
              <>
                <button
                  onClick={markTried}
                  className={activityStatus.tried ? 'btn-primary active' : 'btn-primary'}
                  disabled={activityStatus.tried}
                >
                  {activityStatus.tried ? 'Tried!' : 'Mark as Tried'}
                </button>
                <button
                  onClick={markWantToTry}
                  className={activityStatus.wantToTry ? 'btn-secondary active' : 'btn-secondary'}
                  disabled={activityStatus.wantToTry}
                >
                  {activityStatus.wantToTry ? 'On your list!' : 'Want to Try'}
                </button>
              </>
            ) : (
              <p className="auth-prompt"><Link to="/login">Log in</Link> to track this snack</p>
            )}
          </div>
        </div>
      </div>

      {(snack.nutrition.calories != null || snack.nutrition.fat != null || snack.nutrition.sugar != null || snack.nutrition.protein != null) && (
        <div className="nutrition-box">
          <h2>Nutrition Facts <span className="per100">per 100g</span></h2>
          <table>
            <tbody>
              <NutritionRow label="Calories"  value={snack.nutrition.calories} unit=" kcal" />
              <NutritionRow label="Fat"       value={snack.nutrition.fat}      unit="g" />
              <NutritionRow label="Sugar"     value={snack.nutrition.sugar}    unit="g" />
              <NutritionRow label="Protein"   value={snack.nutrition.protein}  unit="g" />
            </tbody>
          </table>
        </div>
      )}

      <div className="reviews-section">
        <h2>Reviews</h2>

        {user && !hasReviewed && (
          <form onSubmit={submitReview} className="review-form">
            <div className="star-picker">
              {[1,2,3,4,5].map(n => (
                <button
                  type="button"
                  key={n}
                  className={n <= rating ? 'star filled' : 'star'}
                  onClick={() => setRating(n)}
                >★</button>
              ))}
            </div>
            <textarea
              value={reviewText}
              onChange={e => setReviewText(e.target.value)}
              placeholder="Write a review (optional)"
              rows={3}
            />
            {reviewError && <p className="error">{reviewError}</p>}
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}

        {reviews.length === 0 && <p className="status">No reviews yet. Be the first!</p>}

        {reviews.map(review => (
          <div key={review._id} className="review-card">
            <div className="review-header">
              <Link to={`/profile/${review.userId.username}`} className="review-author">
                {review.userId.username}
              </Link>
              <Stars rating={review.rating} />
            </div>
            {review.reviewText && <p className="review-text">{review.reviewText}</p>}
            <p className="review-date">{new Date(review.createdAt).toLocaleDateString()}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

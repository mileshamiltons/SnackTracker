import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import api from '../api'

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [snacks, setSnacks] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const q = searchParams.get('q')
    if (!q) return
    setQuery(q)
    setLoading(true)
    setError(null)
    api.get(`/api/snacks/search?q=${encodeURIComponent(q)}`)
      .then(res => setSnacks(res.data.snacks))
      .catch(() => setError('Search failed. Try again.'))
      .finally(() => setLoading(false))
  }, [searchParams])

  const handleSubmit = e => {
    e.preventDefault()
    if (query.trim()) setSearchParams({ q: query.trim() })
  }

  return (
    <div className="page">
      <form onSubmit={handleSubmit} className="search-form">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search snacks..."
          className="search-input"
        />
        <button type="submit" className="btn-primary">Search</button>
      </form>

      {loading && <p className="status">Searching...</p>}
      {error && <p className="status error">{error}</p>}

      {!loading && snacks.length === 0 && searchParams.get('q') && (
        <p className="status">No results for "{searchParams.get('q')}"</p>
      )}

      <div className="snack-grid">
        {snacks.map(snack => (
          <Link
            key={snack.barcode}
            to={`/snack/${snack.barcode}`}
            className="snack-card"
          >
            {snack.imageUrl
              ? <img src={snack.imageUrl} alt={snack.name} />
              : <div className="no-image">No image</div>
            }
            <div className="snack-card-body">
              <h3>{snack.name}</h3>
              {snack.brand && <p className="brand">{snack.brand}</p>}
              {snack.nutrition.calories != null && (
                <p className="calories">{Math.round(snack.nutrition.calories)} cal / 100g</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

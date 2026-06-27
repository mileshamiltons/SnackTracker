import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import SnackCard from '../components/SnackCard'

export default function Home() {
  const [query, setQuery]     = useState('')
  const [featured, setFeatured] = useState([])
  const [loading, setLoading]  = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/api/snacks/featured')
      .then(res => setFeatured(res.data.snacks))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSearch = e => {
    e.preventDefault()
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <div>
      <div className="home-hero">
        <h1>Track every snack.</h1>
        <p>Discover, review, and track snacks with friends.</p>
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search snacks..."
            className="search-input"
            autoFocus
          />
          <button type="submit" className="btn-primary">Search</button>
        </form>
      </div>

      <section className="featured-section">
        <h2>Popular Snacks</h2>
        {loading
          ? <p className="status">Loading...</p>
          : <div className="snack-grid">
              {featured.map(snack => (
                <SnackCard key={snack.barcode} snack={snack} />
              ))}
            </div>
        }
      </section>

      <section className="coming-soon-section">
        <h2>Coming Soon</h2>
        <div className="coming-soon-card">
          <div className="coming-soon-icon">+</div>
          <div>
            <h3>Submit a Snack</h3>
            <p>Found a snack we're missing? Soon you'll be able to add it yourself.</p>
          </div>
          <span className="badge-soon">Beta</span>
        </div>
      </section>
    </div>
  )
}

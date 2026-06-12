import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Home() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const handleSearch = e => {
    e.preventDefault()
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <div className="home">
      <h1>Track every snack.</h1>
      <p>Search any snack, see nutrition facts, mark what you've tried.</p>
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
  )
}

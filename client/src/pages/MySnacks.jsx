import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api'
import Icon from '../components/Icon'
import TabBar from '../components/TabBar'
import { Thumb, Segmented } from '../components/ui'
import { statusLabel } from '../lib/ratings'
import { errorMessage } from '../lib/format'

const TABS = [
  { value: 'tried', label: 'Tried' },
  { value: 'want', label: 'Want to try' },
  { value: 'all', label: 'All' }
]

export default function MySnacks() {
  const [params] = useSearchParams()
  const [products, setProducts] = useState(null)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState(params.get('search') ? 'all' : 'tried')
  const [query, setQuery] = useState('')

  useEffect(() => {
    api.get('/api/products/mine')
      .then(r => setProducts(r.data.products))
      .catch(err => setError(errorMessage(err)))
  }, [])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (products ?? []).filter(p => {
      const tried = Boolean(p.myRating?.stars)
      if (tab === 'tried' && !tried) return false
      if (tab === 'want' && tried) return false
      return !q || `${p.name} ${p.brand ?? ''}`.toLowerCase().includes(q)
    })
  }, [products, tab, query])

  const emptyText = query
    ? 'Nothing matches that.'
    : tab === 'tried' ? 'Nothing rated yet. Scan a snack and give it a score.'
    : tab === 'want' ? 'Everything you scan but haven\'t rated shows up here.'
    : 'Scan your first snack to start your list.'

  return (
    <div className="page-with-tabs">
      <div className="page stack-sm">
        <h1 className="title">My snacks</h1>
        <label className="search">
          <Icon name="search" size={18} />
          <span className="sr-only">Search your snacks</span>
          <input type="search" placeholder="Search your snacks" value={query} onChange={e => setQuery(e.target.value)}
            autoFocus={Boolean(params.get('search'))} />
        </label>
        <Segmented label="Filter" options={TABS} value={tab} onChange={setTab} />

        {error && <p className="error">{error}</p>}
        {!products && !error && <div className="spinner" aria-hidden="true" />}
        {products && shown.length === 0 && <p className="empty-box">{emptyText}</p>}

        <ul className="snack-list">
          {shown.map(p => (
            <li key={p.id}>
              <Link to={`/snack/${p.gtin}`} className={`snack-row ${p.status === 'gone' ? 'gone' : ''}`}>
                <Thumb product={p} />
                <span className="snack-row-text">
                  <strong>{p.name}</strong>
                  {p.brand && <span className="small muted">{p.brand}</span>}
                  <span className="badges">
                    <span className={`chip chip-sm chip-${p.status}`}>{statusLabel(p.status)}</span>
                    {p.limitedTime && <span className="chip chip-sm chip-limited">Limited</span>}
                  </span>
                </span>
                <span className={`score-box ${p.myRating?.stars ? '' : 'empty'}`}
                  aria-label={p.myRating?.stars ? `Score ${p.myRating.stars} out of 10` : 'Not rated'}>
                  {p.myRating?.stars ?? '–'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <TabBar />
    </div>
  )
}

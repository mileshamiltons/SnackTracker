import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'
import Icon from '../components/Icon'
import TabBar from '../components/TabBar'
import { Badges, ScoreCard, Segmented, Switch, Pills } from '../components/ui'
import { TASTE_LABELS, HYPE_LABELS, VS_ORIGINAL, STATUSES } from '../lib/ratings'
import { shortDate, errorMessage } from '../lib/format'
import { tap } from '../lib/haptics'

export default function Snack() {
  const { gtin } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get(`/api/products/${gtin}`)
      .then(r => setProduct(r.data.product))
      .catch(err => {
        if (err.response?.status === 404) navigate(`/new/${gtin}`, { replace: true })
        else setError(errorMessage(err))
      })
  }, [gtin, navigate])

  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/mine'))

  if (error) return <div className="page center-page"><p className="error">{error}</p></div>
  if (!product) return <div className="page center-page"><div className="spinner" aria-hidden="true" /></div>

  const setStatus = async status => {
    tap()
    setProduct(p => ({ ...p, status }))
    const r = await api.patch(`/api/products/${gtin}`, { status })
    setProduct(r.data.product)
  }

  const sawAgain = async () => {
    tap()
    const r = await api.post(`/api/products/${gtin}/sightings`, {})
    setProduct(r.data.product)
  }

  const { sightings } = product

  return (
    <div className="page-with-tabs">
      <div className="hero">
        {product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : <span className="muted small">No photo yet</span>}
        <button className="round-btn hero-back" aria-label="Back" onClick={goBack}><Icon name="back" size={20} stroke={2.2} /></button>
      </div>

      <div className="page stack">
        <div className="stack-xs">
          {product.brand && <p className="brand">{product.brand}</p>}
          <h1 className="title">{product.name}</h1>
          <Badges product={product} />
        </div>

        <ScoreCard rating={product.myRating} />

        <section className="stack-sm" aria-labelledby="status-h">
          <h2 id="status-h" className="h2">Still in stores?</h2>
          <Segmented label="Still in stores?" options={STATUSES} value={product.status} onChange={setStatus} />
          <div className="card row-between">
            <div>
              <p className="strong">Seen {sightings.count} {sightings.count === 1 ? 'time' : 'times'}</p>
              {sightings.firstSeen && (
                <p className="small muted">
                  First {shortDate(sightings.firstSeen)}
                  {sightings.count > 1 && ` · last ${shortDate(sightings.lastSeen)}`}
                </p>
              )}
            </div>
            <button className="btn btn-outline btn-sm" onClick={sawAgain}>Saw it again</button>
          </div>
        </section>

        <RatingForm product={product} onSaved={rating => setProduct(p => ({ ...p, myRating: rating }))} />

        <HealthSection product={product} />
      </div>

      <TabBar />
    </div>
  )
}

function RatingForm({ product, onSaved }) {
  const r = product.myRating ?? {}
  const [notes, setNotes] = useState(r.notes ?? '')
  const [error, setError] = useState(null)

  const save = async fields => {
    tap()
    setError(null)
    onSaved({ ...r, ...fields }) // show it right away
    try {
      const res = await api.put(`/api/ratings/${product.id}`, fields)
      onSaved(res.data.rating)
    } catch (err) {
      setError(errorMessage(err, "Couldn't save your rating"))
    }
  }

  // Tapping the selected value again clears it
  const toggle = (key, value) => save({ [key]: r[key] === value ? null : value })

  return (
    <section className="card stack" aria-labelledby="rate-h">
      <h2 id="rate-h" className="h2">Your take</h2>

      <div className="stack-xs">
        <p className="field-label strong">How hyped were you? <span className="muted">(before)</span></p>
        <div className="num-row five">
          {[1, 2, 3, 4, 5].map(n => (
            <button key={n} type="button" aria-label={`Hype ${n} of 5, ${HYPE_LABELS[n]}`} aria-pressed={r.expectation === n}
              className={`num hype ${r.expectation >= n ? 'on' : ''}`} onClick={() => toggle('expectation', n)}>{n}</button>
          ))}
        </div>
        <p className="rating-caption hype-caption" aria-live="polite">
          {r.expectation ? `${r.expectation} · ${HYPE_LABELS[r.expectation]}` : 'Tap how excited you are to try it'}
        </p>
      </div>

      <div className="stack-xs">
        <p className="field-label strong">How did it taste? <span className="muted">(after)</span></p>
        <div className="num-row ten">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
            <button key={n} type="button" aria-label={`${n} out of 10, ${TASTE_LABELS[n]}`} aria-pressed={r.stars === n}
              className={`num ${r.stars === n ? 'on' : ''}`} onClick={() => toggle('stars', n)}>{n}</button>
          ))}
        </div>
        <p className="rating-caption" aria-live="polite">
          {r.stars ? `${r.stars} · ${TASTE_LABELS[r.stars]}` : "Haven't tried it yet"}
        </p>
      </div>

      <div className="stack-xs">
        <p className="field-label strong">Vs. the original flavor</p>
        <Pills options={VS_ORIGINAL} value={r.vsOriginal} onChange={v => toggle('vsOriginal', v)} />
      </div>

      <Switch checked={Boolean(r.buyAgain)} onChange={buyAgain => save({ buyAgain })}>Would buy again</Switch>

      <label className="field">Notes
        <textarea rows={3} value={notes} placeholder="What stood out?"
          onChange={e => setNotes(e.target.value)}
          onBlur={() => { if (notes !== (r.notes ?? '')) save({ notes }) }} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

function HealthSection({ product }) {
  const [open, setOpen] = useState(false)
  const nutrients = [
    ['Calories', product.calories, ''],
    ['Fat', product.fatG, 'g'],
    ['Sugar', product.sugarG, 'g'],
    ['Protein', product.proteinG, 'g'],
    ['Sodium', product.sodiumMg, 'mg']
  ].filter(([, v]) => v !== null && v !== undefined)
  const sourceName = s => (s === 'usda' ? 'USDA' : s === 'off' ? 'Open Food Facts' : 'you')

  return (
    <section className="card collapsible">
      <button className="collapse-btn" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        Nutrition &amp; ingredients
        <Icon name="down" size={20} stroke={2.2} className={open ? 'flip' : ''} />
      </button>
      {open && (
        <div className="stack-sm collapse-body">
          {nutrients.length ? (
            <>
              <p className="small muted">
                Per serving{product.servingSize && ` (${product.servingSize})`}
                {product.nutritionSource && ` · from ${sourceName(product.nutritionSource)}`}
              </p>
              <div className="nutrient-grid">
                {nutrients.map(([label, v, unit]) => (
                  <div key={label}><strong>{v}{unit}</strong><span>{label}</span></div>
                ))}
              </div>
            </>
          ) : <p className="small muted">No nutrition info yet.</p>}
          {product.ingredients && (
            <div className="stack-xs">
              <p className="strong">Ingredients</p>
              <p className="small">{product.ingredients}</p>
            </div>
          )}
          {product.allergens?.length > 0 && (
            <p className="small"><strong>Contains:</strong> {product.allergens.join(', ')}</p>
          )}
        </div>
      )}
    </section>
  )
}

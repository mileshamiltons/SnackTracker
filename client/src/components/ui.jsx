import { TASTE_LABELS, HYPE_LABELS, verdict, statusLabel } from '../lib/ratings'

// Small shared pieces used across the pages

export function Thumb({ product, size = 56 }) {
  return (
    <span className="thumb" style={{ width: size, height: size }}>
      {product?.imageUrl && <img src={product.imageUrl} alt="" loading="lazy" />}
    </span>
  )
}

export function Badges({ product, withStatus = false }) {
  return (
    <div className="badges">
      {withStatus && <span className={`chip chip-${product.status}`}>{statusLabel(product.status)}</span>}
      {product.limitedTime && <span className="chip chip-limited">Limited time</span>}
      {product.exclusiveTo && <span className="chip chip-soft">{product.exclusiveTo} only</span>}
    </div>
  )
}

// The dark score card. Falls back to hype when it hasn't been tasted yet.
export function ScoreCard({ rating, compact = false }) {
  const stars = rating?.stars
  const hype = rating?.expectation
  if (!stars) {
    return (
      <div className={`score-card ${compact ? 'compact' : ''}`}>
        <p className="score-num muted">–</p>
        <div>
          <p className="score-label">Not tried yet</p>
          <p className="score-sub">{hype ? `Hype: ${HYPE_LABELS[hype]}` : 'Rate it once you taste it'}</p>
        </div>
      </div>
    )
  }
  const v = verdict(stars, hype)
  return (
    <div className={`score-card ${compact ? 'compact' : ''}`}>
      <p className="score-num">{stars}<span>/10</span></p>
      <div>
        <p className="score-label">{TASTE_LABELS[stars]}</p>
        {v && <p className="score-sub">{v}</p>}
      </div>
    </div>
  )
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
          className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, children }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch-row" onClick={() => onChange(!checked)}>
      {children}
      <span className={`switch ${checked ? 'on' : ''}`}><span /></span>
    </button>
  )
}

export function Pills({ options, value, onChange }) {
  return (
    <div className="pills">
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={value === o.value}
          className={`pill ${value === o.value ? 'on' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

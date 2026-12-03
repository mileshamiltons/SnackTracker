import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import api from '../api'
import Icon from '../components/Icon'
import { Switch, Pills } from '../components/ui'
import { errorMessage } from '../lib/format'

const STORES = ['Walmart', 'Target', 'Costco', "Trader Joe's"]

// Shown after scanning a barcode we don't have yet: check the draft, pick a photo, save.
export default function NewSnack() {
  const { gtin } = useParams()
  const navigate = useNavigate()
  const [draft, setDraft] = useState(null)
  const [form, setForm] = useState({ name: '', brand: '', photo: 0, limited: false, exclusive: '', otherStore: '', store: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const set = patch => setForm(f => ({ ...f, ...patch }))

  useEffect(() => {
    api.get(`/api/products/${gtin}/lookup`)
      .then(r => {
        const d = r.data.draft
        setDraft(d)
        setForm(f => ({ ...f, name: d.name ?? '', brand: d.brand ?? '' }))
      })
      .catch(() => setDraft({ gtin, found: false, images: [], allergens: [] }))
  }, [gtin])

  const save = async e => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const image = draft.images[form.photo]
    const exclusiveTo = form.exclusive === 'Other' ? form.otherStore : form.exclusive
    try {
      await api.post('/api/products', {
        barcode: gtin,
        name: form.name,
        brand: form.brand,
        infoSource: form.name === draft.name ? draft.infoSource ?? 'user' : 'user',
        imageUrl: image?.url ?? null,
        imageSource: image?.source ?? null,
        limitedTime: form.limited,
        exclusiveTo: exclusiveTo || null,
        store: form.store,
        ...(draft.nutrition ?? {}),
        nutritionSource: draft.nutritionSource,
        ingredients: draft.ingredients,
        ingredientsSource: draft.ingredientsSource,
        allergens: draft.allergens
      })
      navigate(`/snack/${gtin}`, { replace: true })
    } catch (err) {
      if (err.response?.status === 409) return navigate(`/snack/${gtin}`, { replace: true })
      setError(errorMessage(err, "Couldn't save"))
      setSaving(false)
    }
  }

  if (!draft) {
    return (
      <div className="page center-page">
        <div className="spinner" aria-hidden="true" />
        <p className="muted">Looking it up…</p>
      </div>
    )
  }

  const sources = [
    draft.infoSource && `Name & brand from ${draft.infoSource === 'off' ? 'Open Food Facts' : 'USDA'}`,
    draft.nutritionSource && `nutrition from ${draft.nutritionSource === 'usda' ? 'USDA' : 'Open Food Facts'}`
  ].filter(Boolean).join(' · ')

  return (
    <form className="page stack" onSubmit={save}>
      <header className="page-top">
        <Link to="/" className="round-btn" aria-label="Back to scanner"><Icon name="back" size={20} stroke={2.2} /></Link>
        <span className="muted mono">{gtin}</span>
      </header>

      <div>
        <h1 className="title">New snack!</h1>
        <p className="muted">
          {draft.found
            ? "First time it's been scanned here. We filled in what we could. Check it and save."
            : "We couldn't find this one anywhere, so fill it in yourself."}
        </p>
      </div>

      <section className="stack-sm" aria-labelledby="pick-photo">
        <div className="row-between">
          <h2 id="pick-photo" className="h2">Pick a photo</h2>
          {draft.images.length > 0 && <span className="small muted">From Open Food Facts</span>}
        </div>
        {draft.images.length ? (
          <div className="photo-grid">
            {draft.images.map((img, i) => (
              <button key={img.url} type="button" className={`photo-tile ${form.photo === i ? 'on' : ''}`}
                aria-pressed={form.photo === i} aria-label={`Photo ${i + 1}`} onClick={() => set({ photo: i })}>
                <img src={img.url} alt="" />
                {form.photo === i && <span className="photo-check"><Icon name="check" size={14} stroke={3} /></span>}
              </button>
            ))}
          </div>
        ) : (
          <p className="empty-box">No photos found yet. You'll be able to add your own from the iPhone app.</p>
        )}
      </section>

      <section className="card stack-sm">
        <label className="field">Name
          <input value={form.name} onChange={e => set({ name: e.target.value })} required />
        </label>
        <label className="field">Brand
          <input value={form.brand} onChange={e => set({ brand: e.target.value })} />
        </label>
        {sources && <p className="small muted">{sources}</p>}
      </section>

      <section className="card stack-sm" aria-labelledby="avail">
        <h2 id="avail" className="h2">How rare is it?</h2>
        <Switch checked={form.limited} onChange={limited => set({ limited })}>Limited time / seasonal</Switch>
        <div className="stack-xs">
          <p className="field-label">Only sold at</p>
          <Pills
            options={[{ value: '', label: 'Anywhere' }, ...STORES.map(s => ({ value: s, label: s })), { value: 'Other', label: 'Other…' }]}
            value={form.exclusive}
            onChange={exclusive => set({ exclusive })}
          />
          {form.exclusive === 'Other' && (
            <input className="input" placeholder="Store name" aria-label="Store name" value={form.otherStore}
              onChange={e => set({ otherStore: e.target.value })} />
          )}
        </div>
        <label className="field">Where are you right now? (optional)
          <input placeholder="e.g. Meijer on 28th St" value={form.store} onChange={e => set({ store: e.target.value })} />
        </label>
      </section>

      {error && <p className="error" role="alert">{error}</p>}
      <div className="stack-xs">
        <button className="btn btn-primary btn-lg" disabled={saving || !form.name.trim()}>{saving ? 'Saving…' : 'Save snack'}</button>
        <p className="small muted center">Saved as <strong>Spotted</strong>. Rate it after you try it.</p>
      </div>
    </form>
  )
}

import { useEffect, useRef, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import api from '../api'
import Icon from '../components/Icon'
import TabBar from '../components/TabBar'
import { Thumb, Badges, ScoreCard } from '../components/ui'
import { scanSuccess, tap } from '../lib/haptics'
import { shortDate, timeAgo, errorMessage } from '../lib/format'

// Grocery barcodes only; skipping QR etc. keeps the scanner fast
const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [
  BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.EAN_13, BarcodeFormat.EAN_8
]]])

export default function Scan() {
  const videoRef = useRef(null)
  const controlsRef = useRef(null)
  const busy = useRef(false)
  const navigate = useNavigate()

  const [cameraError, setCameraError] = useState(null)
  const [torch, setTorch] = useState(null) // null = not supported
  const [hit, setHit] = useState(null)     // product shown in the sheet
  const [notice, setNotice] = useState(null)
  const [recent, setRecent] = useState([])

  useEffect(() => {
    api.get('/api/products/mine').then(r => setRecent(r.data.products.slice(0, 2))).catch(() => {})
  }, [])

  const handleCode = useCallback(async (code, format) => {
    busy.current = true
    scanSuccess()
    try {
      const res = await api.get(`/api/products/${code}`, { params: { format } })
      setHit(res.data.product)
    } catch (err) {
      if (err.response?.status === 404) return navigate(`/new/${err.response.data.gtin}`)
      setNotice(err.response?.status === 400 ? "That barcode didn't read right. Try again." : errorMessage(err))
      setTimeout(() => { busy.current = false; setNotice(null) }, 2000)
    }
  }, [navigate])

  // Start the camera and keep decoding until a code is read
  useEffect(() => {
    let cancelled = false
    const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 })
    reader.decodeFromConstraints(
      { video: { facingMode: 'environment' } },
      videoRef.current,
      result => {
        if (!result || busy.current) return
        const format = BarcodeFormat[result.getBarcodeFormat()]
        handleCode(result.getText(), format)
      }
    ).then(controls => {
      if (cancelled) return controls.stop()
      controlsRef.current = controls
      if (controls.switchTorch) setTorch(false)
    }).catch(err => {
      if (!cancelled) setCameraError(err?.name === 'NotAllowedError'
        ? 'Camera access is off. Turn it on in Settings to scan.'
        : 'No camera found on this device.')
    })
    return () => { cancelled = true; controlsRef.current?.stop() }
  }, [handleCode])

  const toggleTorch = async () => {
    const next = !torch
    await controlsRef.current?.switchTorch?.(next).catch(() => {})
    setTorch(next)
  }

  const closeSheet = () => { setHit(null); busy.current = false }

  const sawAgain = async () => {
    tap()
    const res = await api.post(`/api/products/${hit.gtin}/sightings`, {})
    setHit({ ...res.data.product, justLogged: true })
  }

  return (
    <div className="scan-page">
      <video ref={videoRef} className="scan-video" muted playsInline />

      <header className="scan-header">
        <h1>Scan a snack</h1>
        {torch !== null && (
          <button className="round-btn dark" aria-label="Flashlight" aria-pressed={torch} onClick={toggleTorch}>
            <Icon name="flash" size={20} />
          </button>
        )}
      </header>

      <div className="scan-frame" aria-hidden="true"><span className="scan-line" /></div>

      <div className="scan-hint">
        {cameraError ? <p className="scan-error">{cameraError}</p> : <p>Line up the barcode inside the box</p>}
        <p className="scan-alt">No bag? <Link to="/mine?search=1">Search by name</Link></p>
        {notice && <p className="scan-notice" role="status">{notice}</p>}
        {import.meta.env.DEV && <DevEntry onSubmit={handleCode} />}
      </div>

      {recent.length > 0 && (
        <section className="scan-recent" aria-label="Recent scans">
          <h2>Recent</h2>
          <div>
            {recent.map(p => (
              <Link key={p.id} to={`/snack/${p.gtin}`} className="recent-item">
                <Thumb product={p} size={40} />
                <span>
                  <strong>{p.name}</strong>
                  <small>{timeAgo(p.sightings?.lastSeen ?? p.updatedAt)}</small>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <TabBar dark />

      {hit && (
        <div className="sheet-backdrop" onClick={closeSheet}>
          <section className="sheet" aria-label="Scanned snack" onClick={e => e.stopPropagation()}>
            <span className="sheet-handle" />
            <button className="sheet-close" aria-label="Scan another" onClick={closeSheet}><Icon name="close" size={20} /></button>
            <div className="hit-head">
              <Thumb product={hit} size={84} />
              <div>
                {hit.brand && <p className="brand">{hit.brand}</p>}
                <h2>{hit.name}</h2>
                <Badges product={hit} withStatus />
              </div>
            </div>
            <ScoreCard rating={hit.myRating} compact />
            <p className="muted">
              Seen {hit.sightings.count} {hit.sightings.count === 1 ? 'time' : 'times'}
              {hit.sightings.count > 1 && ` · last ${shortDate(hit.sightings.lastSeen)}`}
            </p>
            <div className="btn-row">
              <button className="btn btn-outline" onClick={sawAgain} disabled={hit.justLogged}>
                {hit.justLogged ? 'Logged ✓' : 'Saw it again'}
              </button>
              <Link className="btn btn-primary" to={`/snack/${hit.gtin}`}>Open snack</Link>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

// Dev only: type a barcode when there's no camera handy
function DevEntry({ onSubmit }) {
  const [code, setCode] = useState('')
  return (
    <form className="dev-entry" onSubmit={e => { e.preventDefault(); if (code) onSubmit(code.trim()) }}>
      <input value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" placeholder="Dev: type a barcode" aria-label="Barcode" />
      <button type="submit">Go</button>
    </form>
  )
}

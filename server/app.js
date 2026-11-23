import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth.js'
import productRoutes from './routes/products.js'
import ratingRoutes from './routes/ratings.js'

const app = express()

// Allowed origins: the Vite dev server, the Capacitor iOS app, and anything in CLIENT_ORIGINS
const allowed = new Set([
  'http://localhost:5173',
  'capacitor://localhost',
  'http://localhost',
  ...(process.env.CLIENT_ORIGINS?.split(',').map(s => s.trim()).filter(Boolean) ?? [])
])
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowed.has(origin)) }))
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (req, res) => res.json({ ok: true }))
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/ratings', ratingRoutes)

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }))

// Express 5 passes errors from async handlers here
app.use((err, req, res, next) => {
  console.error(err)
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Server error' })
})

export default app

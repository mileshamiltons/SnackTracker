import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import passport from './config/passport.js'
import authRoutes from './routes/auth.js'
import snackRoutes from './routes/snacks.js'
import userRoutes from './routes/users.js'
import reviewRoutes from './routes/reviews.js'
import feedRoutes from './routes/feed.js'
import adminRoutes from './routes/admin.js'

const app = express()

app.use(cors({ origin: 'http://localhost:5173', credentials: true }))
app.use(express.json())
app.use(cookieParser())
app.use(passport.initialize())

app.use('/api/auth', authRoutes)
app.use('/api/snacks', snackRoutes)
app.use('/api/users', userRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/feed', feedRoutes)
app.use('/api/admin', adminRoutes)

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    const port = process.env.PORT || 5000
    app.listen(port, () => console.log(`Server running on port ${port}`))
  })
  .catch(err => console.error('DB connection failed:', err))

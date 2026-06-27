import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import passport from '../config/passport.js'
import User from '../models/User.js'

const router = Router()
const COOKIE_OPTS = { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 }

router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body
    const hashed = await bcrypt.hash(password, 10)
    const user = await User.create({ username, email, password: hashed })
    const token = jwt.sign({ id: user._id, username: user.username, isAdmin: user.isAdmin }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.cookie('token', token, COOKIE_OPTS)
    res.json({ user: { id: user._id, username: user.username, email: user.email, isAdmin: user.isAdmin } })
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'Username or email already taken' })
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(400).json({ error: 'Invalid credentials' })
    const match = await bcrypt.compare(password, user.password)
    if (!match) return res.status(400).json({ error: 'Invalid credentials' })
    const token = jwt.sign({ id: user._id, username: user.username, isAdmin: user.isAdmin }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.cookie('token', token, COOKIE_OPTS)
    res.json({ user: { id: user._id, username: user.username, email: user.email, isAdmin: user.isAdmin } })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/logout', (req, res) => {
  res.clearCookie('token')
  res.json({ message: 'Logged out' })
})

router.get('/me', async (req, res) => {
  const token = req.cookies.token
  if (!token) return res.json({ user: null })
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.id).select('-password')
    res.json({ user })
  } catch {
    res.json({ user: null })
  }
})

router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
)

router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: 'http://localhost:5173/login' }),
  (req, res) => {
    const token = jwt.sign({ id: req.user._id, username: req.user.username, isAdmin: req.user.isAdmin }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.cookie('token', token, COOKIE_OPTS)
    res.redirect(`http://localhost:5173/profile/${req.user.username}`)
  }
)

export default router

import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { db, users } from '../db/index.js'
import requireAuth, { signToken } from '../middleware/auth.js'

const router = Router()

const publicUser = u => ({ id: u.id, username: u.username, email: u.email, avatarUrl: u.avatarUrl, isAdmin: u.isAdmin })

router.post('/register', async (req, res) => {
  const { username, email, password } = req.body ?? {}
  if (!username?.trim() || !email?.trim() || !password || password.length < 8) {
    return res.status(400).json({ error: 'Username, email and a password of at least 8 characters are required' })
  }
  try {
    const [user] = await db.insert(users).values({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(password, 10)
    }).returning()
    res.status(201).json({ token: signToken(user), user: publicUser(user) })
  } catch (err) {
    if (err.cause?.code === '23505' || err.code === '23505') {
      return res.status(400).json({ error: 'Username or email already taken' })
    }
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (!email || !password) return res.status(400).json({ error: 'Invalid credentials' })
  try {
    const user = await db.query.users.findFirst({ where: eq(users.email, email.trim().toLowerCase()) })
    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(400).json({ error: 'Invalid credentials' })
    }
    res.json({ token: signToken(user), user: publicUser(user) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

router.get('/me', requireAuth, async (req, res) => {
  const user = await db.query.users.findFirst({ where: eq(users.id, req.user.id) })
  if (!user) return res.status(401).json({ error: 'Account no longer exists' })
  res.json({ user: publicUser(user) })
})

// Logging out = the client deletes its token; there's no server-side session to clear.

export default router

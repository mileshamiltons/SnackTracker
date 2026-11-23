import jwt from 'jsonwebtoken'

export const TOKEN_TTL = '30d'

export function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, isAdmin: user.isAdmin },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  )
}

// Reads "Authorization: Bearer <token>". Tokens replace cookies because iOS
// blocks the cookies in a Capacitor app, where the app and API are on different origins.
function readToken(req) {
  const header = req.get('authorization') || ''
  return header.startsWith('Bearer ') ? header.slice(7) : null
}

export function optionalAuth(req, res, next) {
  const token = readToken(req)
  if (token) {
    try { req.user = jwt.verify(token, process.env.JWT_SECRET) } catch { /* treat as signed out */ }
  }
  next()
}

export default function requireAuth(req, res, next) {
  const token = readToken(req)
  if (!token) return res.status(401).json({ error: 'Not authenticated' })
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}

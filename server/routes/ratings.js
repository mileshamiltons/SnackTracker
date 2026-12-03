import { Router } from 'express'
import { and, eq } from 'drizzle-orm'
import { db, ratings, products } from '../db/index.js'
import requireAuth from '../middleware/auth.js'

const router = Router()
const VS = ['worse', 'same', 'better', 'no_original']

// expectation (hype) is 1-5, stars (taste) is 1-10
const MAX = { expectation: 5, stars: 10 }
const inRange = (v, max) => (v === null ? null : Number.isInteger(v) && v >= 1 && v <= max ? v : undefined)

// Create or update your rating for a product. Send only the fields you're changing.
// Setting expectation without stars = want to try. Setting stars = tried.
router.put('/:productId', requireAuth, async (req, res) => {
  const productId = Number(req.params.productId)
  const body = req.body ?? {}
  const fields = {}

  for (const k of ['expectation', 'stars']) {
    if (k in body) {
      const v = inRange(body[k], MAX[k])
      if (v === undefined) return res.status(400).json({ error: `${k} must be 1-${MAX[k]} or null` })
      fields[k] = v
    }
  }
  if ('vsOriginal' in body) {
    if (body.vsOriginal !== null && !VS.includes(body.vsOriginal)) return res.status(400).json({ error: 'Invalid vsOriginal' })
    fields.vsOriginal = body.vsOriginal
  }
  if ('buyAgain' in body) fields.buyAgain = body.buyAgain === null ? null : Boolean(body.buyAgain)
  if ('notes' in body) fields.notes = typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim() : null
  if ('stars' in fields) fields.triedAt = fields.stars === null ? null : new Date()

  if (!Object.keys(fields).length) return res.status(400).json({ error: 'Nothing to update' })

  const product = await db.query.products.findFirst({ where: eq(products.id, productId), columns: { id: true } })
  if (!product) return res.status(404).json({ error: 'Product not found' })

  const [rating] = await db.insert(ratings)
    .values({ userId: req.user.id, productId, ...fields })
    .onConflictDoUpdate({ target: [ratings.userId, ratings.productId], set: { ...fields, updatedAt: new Date() } })
    .returning()
  res.json({ rating })
})

router.delete('/:productId', requireAuth, async (req, res) => {
  await db.delete(ratings).where(and(eq(ratings.userId, req.user.id), eq(ratings.productId, Number(req.params.productId))))
  res.json({ ok: true })
})

export default router

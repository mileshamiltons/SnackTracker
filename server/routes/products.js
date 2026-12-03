import { Router } from 'express'
import { and, eq, sql, desc } from 'drizzle-orm'
import { db, products, sightings, ratings } from '../db/index.js'
import { normalizeBarcode } from '../lib/barcode.js'
import { lookupBarcode } from '../lib/lookup.js'
import requireAuth, { optionalAuth } from '../middleware/auth.js'

const router = Router()

const SOURCES = ['usda', 'off', 'web', 'user']
const STATUSES = ['spotted', 'still_around', 'gone']

const text = v => (typeof v === 'string' && v.trim() ? v.trim() : null)
const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v))
const source = v => (SOURCES.includes(v) ? v : null)

// Fields the confirm form can set. Anything not listed is ignored.
function productFields(body) {
  const f = {}
  if ('name' in body)              f.name = text(body.name)
  if ('brand' in body)             f.brand = text(body.brand)
  if ('infoSource' in body)        f.infoSource = source(body.infoSource) ?? 'user'
  if ('imageUrl' in body)          f.imageUrl = text(body.imageUrl)
  if ('imageSource' in body)       f.imageSource = source(body.imageSource)
  if ('limitedTime' in body)       f.limitedTime = Boolean(body.limitedTime)
  if ('exclusiveTo' in body)       f.exclusiveTo = text(body.exclusiveTo)
  if ('status' in body && STATUSES.includes(body.status)) f.status = body.status
  if ('servingSize' in body)       f.servingSize = text(body.servingSize)
  for (const k of ['calories', 'fatG', 'sugarG', 'proteinG', 'sodiumMg']) {
    if (k in body) f[k] = num(body[k])
  }
  if ('nutritionSource' in body)   f.nutritionSource = source(body.nutritionSource)
  if ('ingredients' in body)       f.ingredients = text(body.ingredients)
  if ('allergens' in body)         f.allergens = Array.isArray(body.allergens) ? body.allergens.map(text).filter(Boolean) : null
  if ('ingredientsSource' in body) f.ingredientsSource = source(body.ingredientsSource)
  return f
}

// Product plus first/last sighting and, if signed in, your rating
async function loadProduct(gtin, userId) {
  const product = await db.query.products.findFirst({ where: eq(products.gtin, gtin) })
  if (!product) return null

  const [seen] = await db.select({
    firstSeen: sql`min(${sightings.seenAt})`.mapWith(sightings.seenAt),
    lastSeen:  sql`max(${sightings.seenAt})`.mapWith(sightings.seenAt),
    count:     sql`count(*)::int`
  }).from(sightings).where(eq(sightings.productId, product.id))

  const myRating = userId
    ? await db.query.ratings.findFirst({ where: and(eq(ratings.productId, product.id), eq(ratings.userId, userId)) })
    : null

  return { ...product, sightings: seen, myRating: myRating ?? null }
}

function parseGtin(req, res) {
  const gtin = normalizeBarcode(req.params.barcode, req.query.format)
  if (!gtin) res.status(400).json({ error: 'Not a valid barcode' })
  return gtin
}

// Your scanned products, most recently seen first
router.get('/mine', requireAuth, async (req, res) => {
  const lastSeen = sql`max(${sightings.seenAt})`.mapWith(sightings.seenAt)
  const rows = await db.select({
    product:  products,
    rating:   ratings,
    lastSeen,
    firstSeen: sql`min(${sightings.seenAt})`.mapWith(sightings.seenAt)
  })
    .from(products)
    .leftJoin(sightings, and(eq(sightings.productId, products.id), eq(sightings.userId, req.user.id)))
    .leftJoin(ratings, and(eq(ratings.productId, products.id), eq(ratings.userId, req.user.id)))
    .where(sql`${sightings.id} is not null or ${ratings.id} is not null`)
    .groupBy(products.id, ratings.id)
    .orderBy(desc(sql`coalesce(${lastSeen}, ${ratings.updatedAt})`))

  res.json({ products: rows.map(r => ({ ...r.product, myRating: r.rating, sightings: { firstSeen: r.firstSeen, lastSeen: r.lastSeen } })) })
})

// Scan result: 200 with the product if we already have it, 404 with the normalized gtin if not
router.get('/:barcode', optionalAuth, async (req, res) => {
  const gtin = parseGtin(req, res)
  if (!gtin) return
  const product = await loadProduct(gtin, req.user?.id)
  if (!product) return res.status(404).json({ error: 'Not in our database yet', gtin })
  res.json({ product })
})

// Draft for the confirm form, from Open Food Facts (+ USDA when a key is set).
// Always 200: found=false just means the form starts empty.
router.get('/:barcode/lookup', requireAuth, async (req, res) => {
  const gtin = parseGtin(req, res)
  if (!gtin) return
  res.json({ draft: await lookupBarcode(gtin) })
})

// Confirm form submit: creates the product and logs the first sighting
router.post('/', requireAuth, async (req, res) => {
  const gtin = normalizeBarcode(req.body?.barcode, req.body?.format)
  if (!gtin) return res.status(400).json({ error: 'Not a valid barcode' })

  const fields = productFields(req.body)
  if (!fields.name) return res.status(400).json({ error: 'Name is required' })

  const [created] = await db.insert(products)
    .values({ infoSource: 'user', ...fields, gtin, createdBy: req.user.id })
    .onConflictDoNothing({ target: products.gtin })
    .returning()

  if (!created) {
    return res.status(409).json({ error: 'Already in the database', product: await loadProduct(gtin, req.user.id) })
  }

  await db.insert(sightings).values({ productId: created.id, userId: req.user.id, store: text(req.body.store) })
  res.status(201).json({ product: await loadProduct(gtin, req.user.id) })
})

router.patch('/:barcode', requireAuth, async (req, res) => {
  const gtin = parseGtin(req, res)
  if (!gtin) return
  const fields = productFields(req.body ?? {})
  if ('name' in fields && !fields.name) return res.status(400).json({ error: 'Name cannot be empty' })
  if (!Object.keys(fields).length) return res.status(400).json({ error: 'Nothing to update' })

  const [updated] = await db.update(products).set(fields).where(eq(products.gtin, gtin)).returning({ id: products.id })
  if (!updated) return res.status(404).json({ error: 'Product not found' })
  res.json({ product: await loadProduct(gtin, req.user.id) })
})

// "Saw it again": a new sighting; a product marked gone becomes still around
router.post('/:barcode/sightings', requireAuth, async (req, res) => {
  const gtin = parseGtin(req, res)
  if (!gtin) return
  const product = await db.query.products.findFirst({ where: eq(products.gtin, gtin) })
  if (!product) return res.status(404).json({ error: 'Product not found' })

  await db.insert(sightings).values({ productId: product.id, userId: req.user.id, store: text(req.body?.store) })
  if (product.status !== 'still_around') {
    await db.update(products).set({ status: 'still_around' }).where(eq(products.id, product.id))
  }
  res.status(201).json({ product: await loadProduct(gtin, req.user.id) })
})

export default router

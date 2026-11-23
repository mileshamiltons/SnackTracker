import { Router } from 'express'
import Snack from '../models/Snack.js'

const router = Router()
const OFF = 'https://world.openfoodfacts.org'
const OFF_HEADERS = { 'User-Agent': 'SnackTracker/1.0 (https://github.com/mileshamiltons/SnackTracker)' }
const USDA_BASE = 'https://api.nal.usda.gov/fdc/v1'
const FEATURED_TTL_MS = 60 * 60 * 1000

let featuredCache = { snacks: [], fetchedAt: 0 }

function parseNutrition(nutriments = {}) {
  return {
    calories: nutriments['energy-kcal_100g'] ?? null,
    fat:      nutriments['fat_100g']         ?? null,
    sugar:    nutriments['sugars_100g']      ?? null,
    protein:  nutriments['proteins_100g']    ?? null
  }
}

function offProductToDoc(p) {
  return {
    barcode:   p.code,
    name:      p.product_name.trim(),
    brand:     p.brands?.split(',')[0].trim() || null,
    imageUrl:  p.image_front_small_url || p.image_front_url || p.image_url || null,
    nutrition: parseNutrition(p.nutriments)
  }
}

function dedupe(products) {
  const seen = new Set()
  return products.filter(p => {
    const key = `${p.name.toLowerCase()}|${(p.brand || '').toLowerCase()}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const USDA_SNACK_QUERIES = [
  'doritos nacho cheese', 'lays classic chips', 'cheetos crunchy',
  'pringles original', 'oreo cookies', 'cheez-it crackers',
  'fritos corn chips', 'ruffles original', 'takis fuego',
  'goldfish crackers', 'pop tarts', 'nature valley granola bar'
]

async function fetchFromUSDA() {
  const apiKey = process.env.USDA_API_KEY || 'DEMO_KEY'
  const results = []

  for (const query of USDA_SNACK_QUERIES) {
    if (results.length >= 12) break
    try {
      const url = `${USDA_BASE}/foods/search?query=${encodeURIComponent(query)}&dataType=Branded&pageSize=5&api_key=${apiKey}`
      const response = await fetch(url, { signal: AbortSignal.timeout(6000) })
      const data = await response.json()
      const foods = (data.foods || []).filter(f => f.description && f.fdcId && f.gtinUpc)
      if (foods.length) results.push(foods[0])
    } catch { /* skip this query */ }
  }

  return dedupe(results.map(f => ({
    barcode:   String(f.fdcId),
    gtinUpc:   f.gtinUpc,
    name:      f.description,
    brand:     f.brandOwner || f.brandName || null,
    imageUrl:  null,
    nutrition: (() => {
      const find = id => { const n = (f.foodNutrients||[]).find(n => n.nutrientId === id); return n ? n.value : null }
      return { calories: find(1008), fat: find(1004), sugar: find(1063), protein: find(1003) }
    })()
  })))
}

async function fetchImageFromUPC(upc) {
  if (!upc) return null
  try {
    const res = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${upc}`, {
      signal: AbortSignal.timeout(5000)
    })
    const data = await res.json()
    const images = data.items?.[0]?.images || []
    // Only return HTTPS URLs that actually respond with an image
    for (const url of images) {
      if (!url.startsWith('https://')) continue
      try {
        const check = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(3000) })
        const type = check.headers.get('content-type') || ''
        if (check.ok && type.startsWith('image/')) return url
      } catch { /* try next */ }
    }
    return null
  } catch {
    return null
  }
}

router.get('/featured', async (req, res) => {
  if (Date.now() - featuredCache.fetchedAt < FEATURED_TTL_MS && featuredCache.snacks.length >= 6) {
    return res.json({ snacks: featuredCache.snacks })
  }

  // Try OFF first (has images)
  try {
    const url = `${OFF}/cgi/search.pl?action=process&json=1&sort_by=unique_scans_n&page_size=24&tagtype_0=categories&tag_contains_0=contains&tag_0=snacks&fields=code,product_name,brands,image_front_small_url,image_url,nutriments&countries_tags=en:united-states`
    const response = await fetch(url, { headers: OFF_HEADERS, signal: AbortSignal.timeout(8000) })
    const data = await response.json()
    if (!Array.isArray(data.products)) throw new Error('Bad response from OFF')

    const products = dedupe(
      data.products
        .filter(p => p.product_name && p.code && (p.image_front_small_url || p.image_url))
        .map(offProductToDoc)
    ).slice(0, 12)

    const snacks = await Promise.all(products.map(p =>
      Snack.findOneAndUpdate(
        { barcode: p.barcode },
        { $setOnInsert: p },
        { upsert: true, returnDocument: 'after' }
      )
    ))

    featuredCache = { snacks, fetchedAt: Date.now() }
    return res.json({ snacks })
  } catch { /* OFF unavailable */ }

  // DB fallback — serves seeded snacks instantly when OFF is down
  const dbSnacks = await Snack.find({ imageUrl: { $ne: null } }).sort({ createdAt: 1 }).limit(12)
  if (dbSnacks.length >= 6) {
    featuredCache = { snacks: dbSnacks, fetchedAt: Date.now() }
    return res.json({ snacks: dbSnacks })
  }

  // Last resort: USDA + UPCitemdb for images
  try {
    const products = await fetchFromUSDA()

    // Find which barcodes already have images stored so we don't waste UPC calls
    const barcodes = products.map(p => p.barcode)
    const existing = await Snack.find({ barcode: { $in: barcodes }, imageUrl: { $ne: null } }).select('barcode imageUrl')
    const savedImages = Object.fromEntries(existing.map(s => [s.barcode, s.imageUrl]))

    // Fetch UPCitemdb images sequentially for snacks that need one
    const withImages = []
    for (const p of products) {
      const imageUrl = savedImages[p.barcode] || await fetchImageFromUPC(p.gtinUpc)
      withImages.push({ ...p, imageUrl })
    }

    const snacks = await Promise.all(withImages.map(p => {
      const update = {
        $setOnInsert: { name: p.name, brand: p.brand, nutrition: p.nutrition, barcode: p.barcode }
      }
      if (p.imageUrl) {
        update.$set = { imageUrl: p.imageUrl }
      } else {
        update.$setOnInsert.imageUrl = null
      }
      return Snack.findOneAndUpdate(
        { barcode: p.barcode },
        update,
        { upsert: true, returnDocument: 'after' }
      )
    }))

    featuredCache = { snacks, fetchedAt: Date.now() }
    return res.json({ snacks })
  } catch { /* USDA also unavailable */ }

  // Last resort: whatever is in the DB
  const snacks = await Snack.find().sort({ createdAt: -1 }).limit(12)
  featuredCache = { snacks, fetchedAt: Date.now() }
  res.json({ snacks })
})

router.get('/search', async (req, res) => {
  const { q } = req.query
  if (!q?.trim()) return res.json({ snacks: [] })

  try {
    const url = `${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&json=1&page_size=50&fields=code,product_name,brands,image_front_small_url,image_url,nutriments`
    const response = await fetch(url, { headers: OFF_HEADERS })
    const data = await response.json()

    const products = dedupe(
      (data.products || [])
        .filter(p => p.product_name && p.code)
        .map(offProductToDoc)
    ).slice(0, 20)

    const barcodes = products.map(p => p.barcode)
    const existing = await Snack.find({ barcode: { $in: barcodes } }).select('barcode _id averageRating reviewCount')
    const idMap = Object.fromEntries(existing.map(s => [s.barcode, s]))

    const snacks = products.map(p => ({
      ...p,
      _id:           idMap[p.barcode]?._id           || null,
      averageRating: idMap[p.barcode]?.averageRating || 0,
      reviewCount:   idMap[p.barcode]?.reviewCount   || 0,
    }))

    res.json({ snacks })
  } catch {
    res.status(500).json({ error: 'Search failed' })
  }
})

router.get('/:barcode', async (req, res) => {
  const { barcode } = req.params

  const snack = await Snack.findOne({ barcode })
  if (snack) return res.json({ snack })

  try {
    const response = await fetch(`${OFF}/api/v0/product/${barcode}.json`, { headers: OFF_HEADERS })
    const data = await response.json()
    if (data.status !== 1) return res.status(404).json({ error: 'Snack not found' })

    const p = data.product
    const newSnack = await Snack.create({
      barcode,
      name:      p.product_name || 'Unknown',
      brand:     p.brands       || null,
      imageUrl:  p.image_front_url || p.image_url || null,
      nutrition: parseNutrition(p.nutriments)
    })
    res.json({ snack: newSnack })
  } catch {
    res.status(500).json({ error: 'Failed to fetch snack' })
  }
})

export default router

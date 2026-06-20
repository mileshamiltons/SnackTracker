import { Router } from 'express'
import Snack from '../models/Snack.js'

const router = Router()
const OFF = 'https://world.openfoodfacts.org'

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

router.get('/featured', async (req, res) => {
  try {
    const url = `${OFF}/cgi/search.pl?action=process&json=1&sort_by=unique_scans_n&page_size=24&tagtype_0=categories&tag_contains_0=contains&tag_0=snacks&fields=code,product_name,brands,image_front_small_url,image_url,nutriments&countries_tags=en:united-states`
    const response = await fetch(url)
    const data = await response.json()

    const seen = new Set()
    const products = (data.products || [])
      .filter(p => p.product_name && p.code && (p.image_front_small_url || p.image_url))
      .map(offProductToDoc)
      .filter(p => {
        const key = `${p.name.toLowerCase()}|${(p.brand || '').toLowerCase()}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, 12)

    // Upsert all featured snacks so they always have a DB _id
    const snacks = await Promise.all(products.map(p =>
      Snack.findOneAndUpdate(
        { barcode: p.barcode },
        { $setOnInsert: p },
        { upsert: true, new: true }
      )
    ))

    res.json({ snacks })
  } catch {
    res.status(500).json({ error: 'Failed to load featured snacks' })
  }
})

router.get('/search', async (req, res) => {
  const { q } = req.query
  if (!q?.trim()) return res.json({ snacks: [] })

  try {
    const url = `${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&json=1&page_size=50&fields=code,product_name,brands,image_front_small_url,image_url,nutriments`
    const response = await fetch(url)
    const data = await response.json()

    const seen = new Set()
    const products = (data.products || [])
      .filter(p => p.product_name && p.code)
      .map(offProductToDoc)
      .filter(p => {
        const key = `${p.name.toLowerCase()}|${(p.brand || '').toLowerCase()}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, 20)

    // Merge in _id for any snacks already in the DB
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

  let snack = await Snack.findOne({ barcode })
  if (snack) return res.json({ snack })

  try {
    const response = await fetch(`${OFF}/api/v0/product/${barcode}.json`)
    const data = await response.json()
    if (data.status !== 1) return res.status(404).json({ error: 'Snack not found' })

    const p = data.product
    snack = await Snack.create({
      barcode,
      name:      p.product_name || 'Unknown',
      brand:     p.brands       || null,
      imageUrl:  p.image_front_url || p.image_url || null,
      nutrition: parseNutrition(p.nutriments)
    })
    res.json({ snack })
  } catch {
    res.status(500).json({ error: 'Failed to fetch snack' })
  }
})

export default router

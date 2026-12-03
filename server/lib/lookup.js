// Builds a draft for the confirm form from outside sources.
// Open Food Facts: name, brand, photos, ingredients, allergens (no key needed).
// USDA FoodData Central: nutrition, used when USDA_API_KEY is set.
// Neither is trusted as the truth: the user checks the draft before saving.
import { toUpcA } from './barcode.js'

const TIMEOUT_MS = 4000
const USER_AGENT = 'SnackTracker/0.1 (personal snack log)'

const clean = v => (typeof v === 'string' && v.trim() ? v.trim() : null)
const round = (v, places = 0) => (Number.isFinite(v) ? Number(v.toFixed(places)) : null)

async function getJson(url) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null // down, slow or offline: the form just starts emptier
  }
}

// --- Open Food Facts ---

const OFF_FIELDS = 'product_name,product_name_en,brands,image_front_url,image_url,selected_images,ingredients_text_en,ingredients_text,allergens_tags,nutriments,serving_size'

export function parseOff(json) {
  const p = json?.status === 1 ? json.product : null
  if (!p) return null

  // Front photo first, then any other distinct display photos
  const images = []
  const add = u => { if (clean(u) && !images.includes(u)) images.push(u) }
  add(p.image_front_url)
  for (const kind of ['front', 'ingredients', 'nutrition']) {
    const byLang = p.selected_images?.[kind]?.display ?? {}
    Object.values(byLang).forEach(add)
  }
  add(p.image_url)

  const n = p.nutriments ?? {}
  const perServing = k => (Number.isFinite(n[`${k}_serving`]) ? n[`${k}_serving`] : null)
  const sodiumG = perServing('sodium')

  return {
    name: clean(p.product_name_en) ?? clean(p.product_name),
    brand: clean(p.brands?.split(',')[0]),
    images,
    ingredients: clean(p.ingredients_text_en) ?? clean(p.ingredients_text),
    allergens: (p.allergens_tags ?? []).map(t => t.replace(/^\w\w:/, '').replace(/-/g, ' ')),
    nutrition: {
      servingSize: clean(p.serving_size),
      calories: round(perServing('energy-kcal')),
      fatG: round(perServing('fat'), 1),
      sugarG: round(perServing('sugars'), 1),
      proteinG: round(perServing('proteins'), 1),
      sodiumMg: sodiumG === null ? null : round(sodiumG * 1000)
    }
  }
}

// --- USDA FoodData Central (branded foods carry the UPC) ---

export function parseUsda(json, gtin) {
  const upc = toUpcA(gtin)
  const strip = s => String(s ?? '').replace(/^0+/, '')
  const food = (json?.foods ?? []).find(f => strip(f.gtinUpc) === strip(upc ?? gtin))
  if (!food) return null

  const label = food.labelNutrients ?? {}
  const v = k => (Number.isFinite(label[k]?.value) ? label[k].value : null)
  const serving = food.servingSize ? `${round(food.servingSize, 1)} ${String(food.servingSizeUnit ?? '').toLowerCase()}`.trim() : null

  return {
    name: clean(food.description),
    brand: clean(food.brandName) ?? clean(food.brandOwner),
    ingredients: clean(food.ingredients),
    nutrition: {
      servingSize: clean(food.householdServingFullText) ? `${food.householdServingFullText} (${serving})` : serving,
      calories: round(v('calories')),
      fatG: round(v('fat'), 1),
      sugarG: round(v('sugars'), 1),
      proteinG: round(v('protein'), 1),
      sodiumMg: round(v('sodium'))
    }
  }
}

const hasNutrition = n => n && Object.entries(n).some(([k, v]) => k !== 'servingSize' && v !== null)

// Title-case USDA's ALL CAPS names
const tidy = s => (s && s === s.toUpperCase() ? s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : s)

export function mergeDraft(gtin, off, usda) {
  const nutrition = hasNutrition(usda?.nutrition) ? usda.nutrition : hasNutrition(off?.nutrition) ? off.nutrition : null
  const ingredients = off?.ingredients ?? usda?.ingredients ?? null
  return {
    gtin,
    found: Boolean(off || usda),
    name: off?.name ?? tidy(usda?.name) ?? null,
    brand: off?.brand ?? tidy(usda?.brand) ?? null,
    infoSource: off?.name ? 'off' : usda?.name ? 'usda' : null,
    images: (off?.images ?? []).map(url => ({ url, source: 'off' })),
    ingredients,
    ingredientsSource: off?.ingredients ? 'off' : usda?.ingredients ? 'usda' : null,
    allergens: off?.allergens ?? [],
    nutrition,
    nutritionSource: nutrition ? (nutrition === usda?.nutrition ? 'usda' : 'off') : null
  }
}

export async function lookupBarcode(gtin, { usdaKey = process.env.USDA_API_KEY } = {}) {
  const offCode = gtin.startsWith('0') ? gtin.slice(1) : gtin // OFF files US products under the 12-digit UPC
  const [offJson, usdaJson] = await Promise.all([
    getJson(`https://world.openfoodfacts.org/api/v2/product/${offCode}.json?fields=${OFF_FIELDS}`),
    usdaKey
      ? getJson(`https://api.nal.usda.gov/fdc/v1/foods/search?dataType=Branded&pageSize=5&query=${toUpcA(gtin) ?? gtin}&api_key=${encodeURIComponent(usdaKey)}`)
      : null
  ])
  return mergeDraft(gtin, parseOff(offJson), parseUsda(usdaJson, gtin))
}

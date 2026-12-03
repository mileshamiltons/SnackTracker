import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseOff, parseUsda, mergeDraft } from './lookup.js'

const off = {
  status: 1,
  product: {
    product_name: 'Pickle Chips', brands: 'Crunch Co.,Crunch Holdings',
    image_front_url: 'https://img/front.jpg',
    selected_images: { front: { display: { en: 'https://img/front.jpg' } }, ingredients: { display: { en: 'https://img/ingr.jpg' } } },
    ingredients_text: 'Potatoes, oil, vinegar', allergens_tags: ['en:milk', 'en:tree-nuts'],
    serving_size: '28 g', nutriments: { 'energy-kcal_serving': 150.4, fat_serving: 9.04, sodium_serving: 0.2 }
  }
}

const usda = {
  foods: [
    { gtinUpc: '999999999999', description: 'WRONG' },
    { gtinUpc: '036000291452', description: 'PICKLE KETTLE CHIPS', brandOwner: 'CRUNCH CO', ingredients: 'POTATOES',
      servingSize: 28, servingSizeUnit: 'G', householdServingFullText: '1 oz',
      labelNutrients: { calories: { value: 160 }, fat: { value: 10 }, sugars: { value: 1 }, protein: { value: 2 }, sodium: { value: 210 } } }
  ]
}

test('parseOff pulls name, first brand, distinct photos, allergens and per-serving nutrition', () => {
  const r = parseOff(off)
  assert.equal(r.name, 'Pickle Chips')
  assert.equal(r.brand, 'Crunch Co.')
  assert.deepEqual(r.images, ['https://img/front.jpg', 'https://img/ingr.jpg'])
  assert.deepEqual(r.allergens, ['milk', 'tree nuts'])
  assert.equal(r.nutrition.calories, 150)
  assert.equal(r.nutrition.sodiumMg, 200)
  assert.equal(parseOff({ status: 0 }), null)
})

test('parseUsda only uses the food whose UPC matches', () => {
  const r = parseUsda(usda, '0036000291452')
  assert.equal(r.nutrition.calories, 160)
  assert.equal(r.nutrition.servingSize, '1 oz (28 g)')
  assert.equal(parseUsda({ foods: [usda.foods[0]] }, '0036000291452'), null)
})

test('mergeDraft prefers OFF for names/photos and USDA for nutrition', () => {
  const d = mergeDraft('0036000291452', parseOff(off), parseUsda(usda, '0036000291452'))
  assert.equal(d.name, 'Pickle Chips')
  assert.equal(d.nutritionSource, 'usda')
  assert.equal(d.nutrition.calories, 160)
  assert.equal(d.images[0].source, 'off')

  const usdaOnly = mergeDraft('0036000291452', null, parseUsda(usda, '0036000291452'))
  assert.equal(usdaOnly.name, 'Pickle Kettle Chips')
  assert.equal(usdaOnly.brand, 'Crunch Co')

  const none = mergeDraft('0036000291452', null, null)
  assert.equal(none.found, false)
  assert.equal(none.nutrition, null)
})

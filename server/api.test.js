// End-to-end check of the API against an in-memory Postgres
process.env.DATABASE_URL = 'memory'
process.env.JWT_SECRET = 'test-secret'

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'

let server, base, token

before(async () => {
  const { default: app } = await import('./app.js')
  server = app.listen(0)
  base = `http://localhost:${server.address().port}/api`
})
after(() => server.close())

const call = async (method, path, body, auth = token) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(auth ? { authorization: `Bearer ${auth}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  })
  return { status: res.status, body: await res.json() }
}

test('register, login and me', async () => {
  const reg = await call('POST', '/auth/register', { username: 'miles', email: 'Me@Example.com', password: 'password123' })
  assert.equal(reg.status, 201)
  const dup = await call('POST', '/auth/register', { username: 'miles', email: 'x@example.com', password: 'password123' })
  assert.equal(dup.status, 400)
  const login = await call('POST', '/auth/login', { email: 'me@example.com', password: 'password123' })
  assert.equal(login.status, 200)
  token = login.body.token
  const me = await call('GET', '/auth/me')
  assert.equal(me.body.user.username, 'miles')
  assert.equal((await call('GET', '/auth/me', null, 'bad')).status, 401)
})

test('scan miss, confirm, then the same product under another barcode form', async () => {
  const miss = await call('GET', '/products/036000291452')
  assert.equal(miss.status, 404)
  assert.equal(miss.body.gtin, '0036000291452')

  assert.equal((await call('GET', '/products/036000291453')).status, 400)

  const created = await call('POST', '/products', {
    barcode: '036000291452', name: 'Test Chips', brand: 'Brand', limitedTime: true,
    exclusiveTo: 'Walmart', calories: '150', allergens: ['milk'], store: 'Walmart #12'
  })
  assert.equal(created.status, 201)
  assert.equal(created.body.product.gtin, '0036000291452')
  assert.equal(created.body.product.calories, 150)
  assert.equal(created.body.product.sightings.count, 1)

  // EAN-13 form of the same code: same product, no duplicate
  const again = await call('POST', '/products', { barcode: '0036000291452', name: 'Dup' })
  assert.equal(again.status, 409)
  const hit = await call('GET', '/products/0036000291452')
  assert.equal(hit.body.product.name, 'Test Chips')
})

test('ratings, status, sightings and my list', async () => {
  const { body: { product } } = await call('GET', '/products/036000291452')

  const want = await call('PUT', `/ratings/${product.id}`, { expectation: 4 })
  assert.equal(want.body.rating.expectation, 4)
  assert.equal(want.body.rating.stars, null)

  assert.equal((await call('PUT', `/ratings/${product.id}`, { stars: 11 })).status, 400)
  assert.equal((await call('PUT', `/ratings/${product.id}`, { expectation: 6 })).status, 400)
  const tried = await call('PUT', `/ratings/${product.id}`, { stars: 8, vsOriginal: 'better', buyAgain: true, notes: 'great' })
  assert.equal(tried.body.rating.expectation, 4) // kept
  assert.ok(tried.body.rating.triedAt)

  await call('PATCH', '/products/036000291452', { status: 'gone' })
  const seen = await call('POST', '/products/036000291452/sightings', { store: 'Target' })
  assert.equal(seen.body.product.status, 'still_around')
  assert.equal(seen.body.product.sightings.count, 2)
  assert.match(seen.body.product.sightings.lastSeen, /^\d{4}-\d\d-\d\dT/) // ISO date, parseable on iOS
  assert.equal(seen.body.product.myRating.stars, 8)

  const mine = await call('GET', '/products/mine')
  assert.equal(mine.body.products.length, 1)
  assert.equal(mine.body.products[0].myRating.notes, 'great')
})

test('writes need a token', async () => {
  assert.equal((await call('POST', '/products', { barcode: '4006381333931', name: 'x' }, null)).status, 401)
})

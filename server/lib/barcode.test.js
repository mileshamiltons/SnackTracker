import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeBarcode, expandUpcE, toUpcA } from './barcode.js'

test('UPC-A and EAN-13 forms of the same product share one key', () => {
  assert.equal(normalizeBarcode('036000291452'), '0036000291452')
  assert.equal(normalizeBarcode('0036000291452'), '0036000291452')
  assert.equal(normalizeBarcode('00036000291452'), '0036000291452') // GTIN-14
})

test('ignores spaces and dashes', () => {
  assert.equal(normalizeBarcode('0 36000 29145 2'), '0036000291452')
  assert.equal(normalizeBarcode('4006381-333931'), '4006381333931')
})

test('UPC-E expands to its UPC-A product', () => {
  assert.equal(expandUpcE('04252614'), '042100005264')
  assert.equal(normalizeBarcode('04252614', 'UPC_E'), '0042100005264')
  // Without a hint: the EAN-8 check digit fails, so it is treated as UPC-E
  assert.equal(normalizeBarcode('04252614'), '0042100005264')
})

test('EAN-8 is padded', () => {
  assert.equal(normalizeBarcode('96385074'), '0000096385074')
})

test('packaging-level GTIN-14 is kept', () => {
  assert.equal(normalizeBarcode('10036000291459'), '10036000291459')
})

test('rejects bad check digits and odd lengths', () => {
  assert.equal(normalizeBarcode('036000291453'), null)
  assert.equal(normalizeBarcode('12345'), null)
  assert.equal(normalizeBarcode(''), null)
  assert.equal(normalizeBarcode(null), null)
})

test('toUpcA', () => {
  assert.equal(toUpcA('0036000291452'), '036000291452')
  assert.equal(toUpcA('4006381333931'), null)
})

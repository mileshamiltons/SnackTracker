// Barcode normalization: every product is stored under exactly one key.
// The same product can be printed or reported as UPC-A (12 digits), EAN-13
// (13), GTIN-14 (14) or UPC-E (8, compressed). These all normalize to GTIN-13.
// A 14-digit code with a non-zero first digit (packaging level) is kept as 14 digits.

export function gs1CheckDigit(body) {
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    // Weights alternate 3,1,3,... starting from the rightmost digit
    const digit = Number(body[body.length - 1 - i])
    sum += i % 2 === 0 ? digit * 3 : digit
  }
  return String((10 - (sum % 10)) % 10)
}

export function hasValidCheckDigit(code) {
  return /^\d{8,14}$/.test(code) && gs1CheckDigit(code.slice(0, -1)) === code.at(-1)
}

// UPC-E (8 digits: number system + 6 digits + check) -> UPC-A (12 digits)
export function expandUpcE(upce) {
  if (!/^[01]\d{7}$/.test(upce)) return null
  const ns = upce[0]
  const m = upce.slice(1, 7)
  const check = upce[7]
  const last = m[5]
  let body
  if (last <= '2')       body = m[0] + m[1] + last + '0000' + m[2] + m[3] + m[4]
  else if (last === '3') body = m[0] + m[1] + m[2] + '00000' + m[3] + m[4]
  else if (last === '4') body = m[0] + m[1] + m[2] + m[3] + '00000' + m[4]
  else                   body = m.slice(0, 5) + '0000' + last
  return ns + body + check
}

/**
 * @param {string} raw     barcode as scanned or typed (non-digits are ignored)
 * @param {string} [format] scanner-reported format, e.g. 'upc_e', 'ean_8'
 * @returns {string|null}  the GTIN-13 (or GTIN-14) key, or null if the barcode is invalid
 */
export function normalizeBarcode(raw, format) {
  let digits = String(raw ?? '').replace(/\D/g, '')
  const fmt = String(format ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')

  if (digits.length === 8) {
    if (fmt === 'upce') {
      digits = expandUpcE(digits)
      if (!digits) return null
    } else if (!hasValidCheckDigit(digits)) {
      // Without a format hint, assume EAN-8 first. If its check digit fails, try UPC-E.
      const upca = expandUpcE(digits)
      if (!upca) return null
      digits = upca
    }
  }

  if (![8, 12, 13, 14].includes(digits.length)) return null
  if (!hasValidCheckDigit(digits)) return null

  if (digits.length === 14) {
    return digits[0] === '0' ? digits.slice(1) : digits
  }
  return digits.padStart(13, '0')
}

// The 12-digit UPC-A form that US sources such as USDA often use, or null if there isn't one
export function toUpcA(gtin) {
  return gtin?.length === 13 && gtin[0] === '0' ? gtin.slice(1) : null
}

// Haptic feedback. Inside the iPhone app (Capacitor) this uses the native Haptics
// plugin once it's installed; in a browser it falls back to navigator.vibrate,
// which Android supports and iOS Safari ignores.
function native() {
  return window.Capacitor?.Plugins?.Haptics ?? null
}

export function scanSuccess() {
  const h = native()
  if (h) return h.notification({ type: 'SUCCESS' }).catch(() => {})
  navigator.vibrate?.(40)
}

export function tap() {
  const h = native()
  if (h) return h.impact({ style: 'LIGHT' }).catch(() => {})
  navigator.vibrate?.(10)
}

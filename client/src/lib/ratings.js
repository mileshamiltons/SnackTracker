// Taste is 1-10 and is the snack's score. Each number has a fixed label.
export const TASTE_LABELS = {
  10: 'Holy grail',
  9: 'Would fight for the last one',
  8: 'Stocking up',
  7: 'Solid snack',
  6: 'Pretty good',
  5: 'Mid',
  4: 'Meh',
  3: 'Regret it',
  2: 'Gross',
  1: 'Trash'
}

// Hype is how excited you were before trying it, 1-5.
export const HYPE_LABELS = {
  1: "Don't care",
  2: 'Curious',
  3: 'Want to try it',
  4: 'Hyped',
  5: 'Need it NOW'
}

// Compare taste (1-10) with hype (1-5, doubled so the scales line up)
export function verdict(stars, expectation) {
  if (!stars || !expectation) return null
  const diff = stars - expectation * 2
  if (diff > 0) return 'Beat the hype'
  if (diff === 0) return 'Lived up to the hype'
  return 'Let down'
}

export const VS_ORIGINAL = [
  { value: 'worse', label: 'Worse' },
  { value: 'same', label: 'Same' },
  { value: 'better', label: 'Better' },
  { value: 'no_original', label: 'No original' }
]

export const STATUSES = [
  { value: 'spotted', label: 'Spotted' },
  { value: 'still_around', label: 'Still around' },
  { value: 'gone', label: 'Gone' }
]
export const statusLabel = v => STATUSES.find(s => s.value === v)?.label ?? v

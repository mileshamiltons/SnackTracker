import { Router } from 'express'
import Snack from '../models/Snack.js'
import Review from '../models/Review.js'
import requireAuth from '../middleware/auth.js'
import requireAdmin from '../middleware/isAdmin.js'

const router = Router()

router.use(requireAuth, requireAdmin)

router.get('/snacks', async (req, res) => {
  try {
    const snacks = await Snack.find().sort({ createdAt: -1 }).limit(100)
    res.json({ snacks })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.delete('/snacks/:id', async (req, res) => {
  try {
    await Snack.findByIdAndDelete(req.params.id)
    await Review.deleteMany({ snackId: req.params.id })
    res.json({ message: 'Snack and its reviews deleted' })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.get('/reviews', async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate('userId', 'username')
      .populate('snackId', 'name brand')
      .sort({ createdAt: -1 })
      .limit(200)
    res.json({ reviews })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.delete('/reviews/:id', async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id)
    if (!review) return res.status(404).json({ error: 'Review not found' })

    const remaining = await Review.find({ snackId: review.snackId })
    const avg = remaining.length
      ? remaining.reduce((sum, r) => sum + r.rating, 0) / remaining.length
      : 0
    await Snack.findByIdAndUpdate(review.snackId, {
      averageRating: Math.round(avg * 10) / 10,
      reviewCount: remaining.length
    })

    res.json({ message: 'Review deleted' })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

export default router

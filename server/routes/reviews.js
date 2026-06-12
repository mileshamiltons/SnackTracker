import { Router } from 'express'
import Review from '../models/Review.js'
import Snack from '../models/Snack.js'
import requireAuth from '../middleware/auth.js'

const router = Router()

router.get('/snack/:snackId', async (req, res) => {
  try {
    const reviews = await Review.find({ snackId: req.params.snackId })
      .populate('userId', 'username')
      .sort({ createdAt: -1 })
    res.json({ reviews })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/', requireAuth, async (req, res) => {
  try {
    const { snackId, rating, reviewText } = req.body
    const review = await Review.create({ userId: req.user.id, snackId, rating, reviewText })

    const all = await Review.find({ snackId })
    const avg = all.reduce((sum, r) => sum + r.rating, 0) / all.length
    await Snack.findByIdAndUpdate(snackId, {
      averageRating: Math.round(avg * 10) / 10,
      reviewCount: all.length
    })

    await review.populate('userId', 'username')
    res.status(201).json({ review })
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'You already reviewed this snack' })
    res.status(500).json({ error: 'Server error' })
  }
})

export default router

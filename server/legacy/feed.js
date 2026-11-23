import { Router } from 'express'
import Activity from '../models/Activity.js'
import User from '../models/User.js'
import requireAuth from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select('following')
    const userIds = [...(me.following || []), req.user.id]

    const activities = await Activity.find({ userId: { $in: userIds } })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('userId',       'username avatarUrl')
      .populate('snackId',      'name brand imageUrl barcode')
      .populate('reviewId',     'rating reviewText')
      .populate('targetUserId', 'username')

    res.json({ activities })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

export default router

import { Router } from 'express'
import User from '../models/User.js'
import Activity from '../models/Activity.js'
import requireAuth from '../middleware/auth.js'

const router = Router()

router.get('/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('-password')
      .populate('triedSnacks',     'name brand imageUrl barcode')
      .populate('wantToTrySnacks', 'name brand imageUrl barcode')
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json({ user })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/:id/follow', requireAuth, async (req, res) => {
  try {
    const targetId = req.params.id
    if (targetId === req.user.id) return res.status(400).json({ error: 'Cannot follow yourself' })
    await User.findByIdAndUpdate(targetId, { $addToSet: { followers: req.user.id } })
    await User.findByIdAndUpdate(req.user.id, { $addToSet: { following: targetId } })
    await Activity.create({ userId: req.user.id, type: 'follow', targetUserId: targetId })
    res.json({ message: 'Followed' })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/:id/unfollow', requireAuth, async (req, res) => {
  try {
    const targetId = req.params.id
    await User.findByIdAndUpdate(targetId, { $pull: { followers: req.user.id } })
    await User.findByIdAndUpdate(req.user.id, { $pull: { following: targetId } })
    res.json({ message: 'Unfollowed' })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/activity/tried', requireAuth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { $addToSet: { triedSnacks: req.body.snackId } })
    await Activity.create({ userId: req.user.id, type: 'tried', snackId: req.body.snackId })
    res.json({ message: 'Marked as tried' })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/activity/untried', requireAuth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { $pull: { triedSnacks: req.body.snackId } })
    res.json({ message: 'Unmarked' })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/activity/want-to-try', requireAuth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { $addToSet: { wantToTrySnacks: req.body.snackId } })
    await Activity.create({ userId: req.user.id, type: 'want_to_try', snackId: req.body.snackId })
    res.json({ message: 'Marked as want to try' })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/activity/remove-want-to-try', requireAuth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { $pull: { wantToTrySnacks: req.body.snackId } })
    res.json({ message: 'Unmarked' })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

export default router

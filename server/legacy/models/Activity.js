import mongoose from 'mongoose'

const activitySchema = new mongoose.Schema({
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:         { type: String, enum: ['tried', 'want_to_try', 'review', 'follow'], required: true },
  snackId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Snack' },
  reviewId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Review' },
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

activitySchema.index({ userId: 1, createdAt: -1 })

export default mongoose.model('Activity', activitySchema)

import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  snackId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Snack', required: true },
  rating:     { type: Number, required: true, min: 1, max: 5 },
  reviewText: String,
  likes:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true })

reviewSchema.index({ userId: 1, snackId: 1 }, { unique: true })

export default mongoose.model('Review', reviewSchema)

import mongoose from 'mongoose'

const snackSchema = new mongoose.Schema({
  barcode:  { type: String, unique: true, sparse: true },
  name:     { type: String, required: true },
  brand:    String,
  imageUrl: String,
  nutrition: {
    calories: Number,
    fat:      Number,
    sugar:    Number,
    protein:  Number
  },
  averageRating: { type: Number, default: 0 },
  reviewCount:   { type: Number, default: 0 }
}, { timestamps: true })

export default mongoose.model('Snack', snackSchema)

import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  username:  { type: String, required: true, unique: true, trim: true },
  email:     { type: String, required: true, unique: true, lowercase: true },
  password:  { type: String },
  googleId:  { type: String, unique: true, sparse: true },
  avatarUrl: { type: String },
  followers:       [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following:       [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  triedSnacks:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'Snack' }],
  wantToTrySnacks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Snack' }],
  isAdmin:         { type: Boolean, default: false }
}, { timestamps: true })

export default mongoose.model('User', userSchema)

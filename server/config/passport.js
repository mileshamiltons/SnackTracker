import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import User from '../models/User.js'

passport.use(new GoogleStrategy({
  clientID:     process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL:  '/api/auth/google/callback'
}, async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findOne({ googleId: profile.id })

    if (!user) {
      const email = profile.emails?.[0]?.value
      user = await User.findOne({ email })

      if (user) {
        user.googleId  = profile.id
        user.avatarUrl = profile.photos?.[0]?.value
        await user.save()
      } else {
        let username = profile.displayName.replace(/\s+/g, '').toLowerCase()
        const exists = await User.findOne({ username })
        if (exists) username = username + Math.floor(Math.random() * 9000 + 1000)

        user = await User.create({
          googleId:  profile.id,
          email,
          username,
          avatarUrl: profile.photos?.[0]?.value
        })
      }
    }

    done(null, user)
  } catch (err) {
    done(err, null)
  }
}))

export default passport

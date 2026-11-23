// Local development only. On Vercel, api/index.js serves the app instead.
import app from './app.js'

const port = process.env.PORT || 5001
app.listen(port, () => console.log(`API running on http://localhost:${port}`))

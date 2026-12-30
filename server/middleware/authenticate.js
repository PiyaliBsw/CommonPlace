import jwt from 'jsonwebtoken'

export function authenticate(secret) {
  return (req, res, next) => {
    const token = req.cookies?.blog_session
    if (!token) return res.status(401).json({ error: 'Please sign in to continue' })
    try {
      const payload = jwt.verify(token, secret)
      req.userId = payload.sub
      return next()
    } catch {
      
      return res.status(401).json({ error: 'Your session has expired; please sign in again' })
    }
  }
}

export function optionalAuthenticate(secret) {
  return (req, res, next) => {
    const token = req.cookies?.blog_session
    if (token) {
      try {
        const payload = jwt.verify(token, secret)
        if (typeof payload === 'object' && typeof payload.sub === 'string') {
          req.userId = payload.sub
        }
      } catch {
        // An absent or expired session is an anonymous user for the session-check endpoint.
      }
    }
    return next()
  }
}

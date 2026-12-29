export function createAuthController(authService) {
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
  const setSession = (res, token) => res.cookie('blog_session', token, cookieOptions)

  return {
    signup: async (req, res) => {
      const result = await authService.signup(req.body ?? {})
      setSession(res, result.token)
      res.status(201).json({ user: result.user })
    },
    signin: async (req, res) => {
      const result = await authService.signin(req.body ?? {})
      setSession(res, result.token)
      res.json({ user: result.user })
    },
    signout: (req, res) => {
      res.clearCookie('blog_session', {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
      })
      res.status(204).end()
    },
    me: async (req, res) => res.json({ user: await authService.getUser(req.userId) }),
  }
}

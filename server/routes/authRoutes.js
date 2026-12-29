import { Router } from 'express'

export function createAuthRoutes(controller, authenticate, optionalAuthenticate) {
  const router = Router()
  router.post('/signup', controller.signup)
  router.post('/signin', controller.signin)
  router.post('/signout', controller.signout)
  router.get('/me', optionalAuthenticate, controller.me)
  return router
}

import { Router } from 'express'

export function createPostRoutes(controller, authenticate, optionalAuthenticate) {
  const router = Router()
  router.get('/', controller.list)
  router.get('/mine', authenticate, controller.mine)
  router.get('/:id', optionalAuthenticate, controller.get)
  router.post('/:id/like', authenticate, controller.like)
  router.post('/', authenticate, controller.create)
  router.put('/:id', authenticate, controller.update)
  router.delete('/:id', authenticate, controller.delete)
  return router
}

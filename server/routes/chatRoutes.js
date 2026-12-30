import { Router } from 'express'

export function createChatRoutes(controller, rateLimiter) {
  const router = Router()
  router.post('/', rateLimiter, controller.chat)
  return router
}

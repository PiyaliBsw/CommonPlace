import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import { createAuthController } from './controllers/authController.js'
import { createPostController } from './controllers/postController.js'
import { authenticate, optionalAuthenticate } from './middleware/authenticate.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { createAuthRoutes } from './routes/authRoutes.js'
import { createPostRoutes } from './routes/postRoutes.js'
import { createUserRepository } from './repositories/userRepository.js'
import { createPostRepository } from './repositories/postRepository.js'
import { createAuthService } from './services/authService.js'
import { createPostService } from './services/postService.js'
import { createChatService } from './services/chatService.js'
import { createGeminiClient } from './llm/geminiClient.js'
import { createChatController } from './controllers/chatController.js'
import { createChatRoutes } from './routes/chatRoutes.js'
import { seedIfEmpty } from './services/seedService.js'

const here = path.dirname(fileURLToPath(import.meta.url))

export async function createApp({
  dataDirectory = process.env.DATA_DIRECTORY
    ? path.resolve(process.env.DATA_DIRECTORY)
    : path.resolve(here, '..', 'data'),
  jwtSecret = process.env.JWT_SECRET,
  seed = true,
  llmClient = createGeminiClient(),
  chatTimeoutMs = Number(process.env.CHAT_TIMEOUT_MS) || 45000,
} = {}) {
  const secret = jwtSecret || (process.env.NODE_ENV === 'production' ? '' : 'development-secret-change-this-before-deploying')
  if (!secret) throw new Error('JWT_SECRET is required when NODE_ENV=production')
  const users = createUserRepository(dataDirectory)
  const posts = createPostRepository(dataDirectory)
  await Promise.all([users.initialize(), posts.initialize()])
  if (seed) await seedIfEmpty(users, posts)

  const authService = createAuthService(users, secret)
  const postService = createPostService(posts, users)
  const chatService = createChatService({
    postService,
    userRepository: users,
    llmClient,
    timeoutMs: chatTimeoutMs,
  })
  const requireAuth = authenticate(secret)
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  app.use('/api/auth', createAuthRoutes(
    createAuthController(authService),
    requireAuth,
    optionalAuthenticate(secret),
  ))
  app.use('/api/posts', createPostRoutes(
    createPostController(postService),
    requireAuth,
    optionalAuthenticate(secret),
  ))
  app.use('/api/chat', createChatRoutes(
    createChatController(chatService),
    rateLimit({
      windowMs: 60 * 1000,
      limit: 10,
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) => res.status(429).json({
        error: 'Chat rate limit reached. Please wait a minute and try again.',
      }),
    }),
  ))
  app.use(notFound)
  app.use(errorHandler)
  return app
}

import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createUserRepository } from '../repositories/userRepository.js'
import { createPostRepository } from '../repositories/postRepository.js'
import { seedIfEmpty } from '../services/seedService.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const directory = path.resolve(here, '..', '..', 'data')
const users = createUserRepository(directory)
const posts = createPostRepository(directory)
await Promise.all([users.initialize(), posts.initialize()])
await users.replaceAll([])
await posts.replaceAll([])
await seedIfEmpty(users, posts)
console.log('Demo users and posts have been restored.')

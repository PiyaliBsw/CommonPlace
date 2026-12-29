import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { HttpError } from '../utils/HttpError.js'
import { requireEmail, requireString } from '../utils/validation.js'

export function createAuthService(userRepository, jwtSecret) {
  return {
    async signup(input) {
      const name = requireString(input.name, 'Name', { min: 2, max: 60 })
      const email = requireEmail(input.email)
      const password = requireString(input.password, 'Password', { min: 8, max: 128 })
      if (!/[a-z]/i.test(password) || !/\d/.test(password)) {
        throw new HttpError(400, 'Password must include at least one letter and one number')
      }
      const user = {
        id: randomUUID(),
        name,
        email,
        passwordHash: await bcrypt.hash(password, 10),
        createdAt: new Date().toISOString(),
      }
      if (!(await userRepository.create(user))) {
        throw new HttpError(409, 'An account with this email already exists')
      }
      return { user: publicUser(user), token: signToken(user.id, jwtSecret) }
    },

    async signin(input) {
      const email = requireEmail(input.email)
      const password = requireString(input.password, 'Password', { min: 1, max: 128 })
      const user = await userRepository.findByEmail(email)
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        throw new HttpError(401, 'Email or password is incorrect')
      }
      return { user: publicUser(user), token: signToken(user.id, jwtSecret) }
    },

    async getUser(id) {
      if (!id) return null
      const user = await userRepository.findById(id)
      return user ? publicUser(user) : null
    },
  }
}

export function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email }
}

function signToken(userId, secret) {
  return jwt.sign({ sub: userId }, secret, { expiresIn: '7d' })
}

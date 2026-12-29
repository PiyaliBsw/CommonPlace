import { HttpError } from './HttpError.js'

export function requireString(value, field, { min = 1, max = 20000 } = {}) {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field} must be a string`)
  }
  const trimmed = value.trim()
  if (trimmed.length < min || trimmed.length > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max} characters`)
  }
  return trimmed
}

export function requireEmail(value) {
  const email = requireString(value, 'Email', { min: 5, max: 254 }).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Enter a valid email address')
  }
  return email
}

export function requirePage(value, fallback, maximum) {
  if (value === undefined) return fallback
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1 || page > maximum) {
    throw new HttpError(400, `Page must be an integer between 1 and ${maximum}`)
  }
  return page
}

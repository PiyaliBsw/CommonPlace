import { randomUUID } from 'node:crypto'
import { HttpError } from '../utils/HttpError.js'
import { requirePage, requireString } from '../utils/validation.js'

export function createPostService(postRepository) {
  return {
    async list(query) {
      const page = requirePage(query.page, 1, 1000000)
      const limit = requirePage(query.limit, 6, 50)
      const posts = (await postRepository.all()).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      )
      const start = (page - 1) * limit
      return {
        posts: posts.slice(start, start + limit),
        pagination: { page, limit, total: posts.length, pages: Math.ceil(posts.length / limit) },
      }
    },

    async get(id) {
      const post = await postRepository.findById(id)
      if (!post) throw new HttpError(404, 'Post not found')
      return post
    },

    async listMine(authorId) {
      return (await postRepository.all())
        .filter((post) => post.authorId === authorId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    },

    async create(input, authorId) {
      const now = new Date().toISOString()
      const post = {
        id: randomUUID(),
        title: requireString(input.title, 'Title', { min: 3, max: 120 }),
        content: requireString(input.content, 'Content', { min: 10, max: 20000 }),
        authorId,
        createdAt: now,
        updatedAt: now,
      }
      await postRepository.create(post)
      return post
    },

    async update(id, input, authorId) {
      const title = requireString(input.title, 'Title', { min: 3, max: 120 })
      const content = requireString(input.content, 'Content', { min: 10, max: 20000 })
      const post = await postRepository.update(id, (existing) => {
        if (existing.authorId !== authorId) throw new HttpError(403, 'You can only edit your own posts')
        return {
          ...existing,
          title,
          content,
          updatedAt: new Date(Math.max(Date.now(), Date.parse(existing.updatedAt) + 1)).toISOString(),
        }
      })
      if (!post) throw new HttpError(404, 'Post not found')
      return post
    },

    async delete(id, authorId) {
      const deleted = await postRepository.delete(id, (post) => {
        if (post.authorId !== authorId) throw new HttpError(403, 'You can only delete your own posts')
      })
      if (!deleted) throw new HttpError(404, 'Post not found')
    },
  }
}

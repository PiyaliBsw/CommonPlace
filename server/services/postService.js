import { randomUUID } from 'node:crypto'
import { HttpError } from '../utils/HttpError.js'
import { requirePage, requireString } from '../utils/validation.js'

export function createPostService(postRepository, userRepository) {
  return {
    async list(query) {
      const page = requirePage(query.page, 1, 1000000)
      const limit = requirePage(query.limit, 6, 50)
      const posts = (await postRepository.all()).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      )
      const start = (page - 1) * limit
      return {
        posts: posts.slice(start, start + limit).map(toPublicPost),
        pagination: { page, limit, total: posts.length, pages: Math.ceil(posts.length / limit) },
      }
    },

    async get(id) {
      const post = await postRepository.findById(id)
      if (!post) throw new HttpError(404, 'Post not found')
      return toPublicPost(post)
    },

    async recordView(id, viewerId) {
      const post = await postRepository.incrementViews(id)
      if (!post) throw new HttpError(404, 'Post not found')
      return {
        post: toPublicPost(post),
        liked: Boolean(viewerId && post.likedBy?.includes(viewerId)),
      }
    },

    async like(id, userId) {
      const post = await postRepository.addLike(id, userId)
      if (!post) throw new HttpError(404, 'Post not found')
      return { likes: post.likes, liked: true }
    },

    async getLatestPosts(limit) {
      const posts = await postRepository.all()
      return posts
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit)
    },

    async searchPosts(query, tag, limit) {
      const normalizedQuery = query.toLowerCase()
      const normalizedTag = tag?.toLowerCase()
      const posts = await postRepository.all()
      return posts
        .filter((post) => {
          const matchesQuery = [post.title, post.content, ...(post.tags ?? [])]
            .some((value) => value.toLowerCase().includes(normalizedQuery))
          const matchesTag = !normalizedTag || (post.tags ?? [])
            .some((value) => value.toLowerCase() === normalizedTag)
          return matchesQuery && matchesTag
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit)
    },

    async getPopularAuthors(limit) {
      const [posts, users] = await Promise.all([postRepository.all(), userRepository.all()])
      const authorStats = new Map()
      for (const post of posts) {
        const current = authorStats.get(post.authorId) ?? { views: 0, likes: 0, posts: [] }
        current.views += post.views ?? 0
        current.likes += post.likes ?? 0
        current.posts.push({ id: post.id, title: post.title, createdAt: post.createdAt })
        authorStats.set(post.authorId, current)
      }
      return users
        .filter((user) => authorStats.has(user.id))
        .map((user) => {
          const stats = authorStats.get(user.id)
          return {
            authorId: user.id,
            name: user.name,
            views: stats.views,
            likes: stats.likes,
            score: stats.views + 5 * stats.likes,
            postCount: stats.posts.length,
            posts: stats.posts
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              .slice(0, 3)
              .map(({ id, title }) => ({ id, title })),
          }
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
    },

    async listMine(authorId) {
      return (await postRepository.all())
        .filter((post) => post.authorId === authorId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(toPublicPost)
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
        views: 0,
        likes: 0,
        likedBy: [],
        tags: normalizeTags(input.tags),
      }
      await postRepository.create(post)
      return toPublicPost(post)
    },

    async update(id, input, authorId) {
      const title = requireString(input.title, 'Title', { min: 3, max: 120 })
      const content = requireString(input.content, 'Content', { min: 10, max: 20000 })
      const tags = normalizeTags(input.tags)
      const post = await postRepository.update(id, (existing) => {
        if (existing.authorId !== authorId) throw new HttpError(403, 'You can only edit your own posts')
        return {
          ...existing,
          title,
          content,
          tags,
          updatedAt: new Date(Math.max(Date.now(), Date.parse(existing.updatedAt) + 1)).toISOString(),
        }
      })
      if (!post) throw new HttpError(404, 'Post not found')
      return toPublicPost(post)
    },

    async delete(id, authorId) {
      const deleted = await postRepository.delete(id, (post) => {
        if (post.authorId !== authorId) throw new HttpError(403, 'You can only delete your own posts')
      })
      if (!deleted) throw new HttpError(404, 'Post not found')
    },
  }
}

function toPublicPost(post) {
  const result = { ...post }
  delete result.likedBy
  return result
}

function normalizeTags(input) {
  if (input === undefined) return []
  if (!Array.isArray(input) || input.length > 10) {
    throw new HttpError(400, 'Tags must be an array of at most 10 strings')
  }
  const tags = input.map((tag) => {
    if (typeof tag !== 'string' || tag.trim().length < 1 || tag.trim().length > 32) {
      throw new HttpError(400, 'Each tag must be between 1 and 32 characters')
    }
    return tag.trim()
  })
  return [...new Set(tags.map((tag) => tag.toLowerCase()))]
}

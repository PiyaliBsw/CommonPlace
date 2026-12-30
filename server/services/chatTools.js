import { HttpError } from '../utils/HttpError.js'

const CONTENT_LIMIT = 1000

export const chatToolDefinitions = [
  {
    type: 'function',
    name: 'getLatestPosts',
    description: 'Get the newest published posts from this blog.',
    strict: true,
    parameters: {
      type: 'object',
      properties: { limit: { type: 'integer', minimum: 1, maximum: 10 } },
      required: ['limit'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'getPopularAuthors',
    description: 'Rank blog authors by total views plus five times total likes.',
    strict: true,
    parameters: {
      type: 'object',
      properties: { limit: { type: 'integer', minimum: 1, maximum: 10 } },
      required: ['limit'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'searchPosts',
    description: 'Search post title, body, and tags. A tag can further narrow the results.',
    strict: true,
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        tag: { type: ['string', 'null'] },
        limit: { type: 'integer', minimum: 1, maximum: 10 },
      },
      required: ['query', 'tag', 'limit'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'getPost',
    description: 'Get one blog post by its exact id.',
    strict: true,
    parameters: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
      additionalProperties: false,
    },
  },
]

export function createChatTools(postService, userRepository) {
  const toolHandlers = {
    getLatestPosts: async (args) => {
      validateKeys(args, ['limit'])
      const limit = validateLimit(args.limit)
      return serializePosts(await postService.getLatestPosts(limit), userRepository)
    },

    getPopularAuthors: async (args) => {
      validateKeys(args, ['limit'])
      return postService.getPopularAuthors(validateLimit(args.limit))
    },

    searchPosts: async (args) => {
      validateKeys(args, ['query', 'tag', 'limit'])
      const query = requireToolString(args.query, 'query', 200)
      const tag = args.tag === null ? null : requireToolString(args.tag, 'tag', 32)
      const limit = validateLimit(args.limit)
      return serializePosts(await postService.searchPosts(query, tag, limit), userRepository)
    },

    getPost: async (args) => {
      validateKeys(args, ['id'])
      const id = requireToolString(args.id, 'id', 128)
      const [post] = await serializePosts([await postService.get(id)], userRepository)
      return post
    },
  }

  return {
    definitions: chatToolDefinitions,
    async execute(name, args) {
      const handler = toolHandlers[name]
      if (!handler) throw new HttpError(400, 'Unknown chat tool')
      return handler(args)
    },
  }
}

function validateKeys(args, expected) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    throw new HttpError(400, 'Tool arguments must be a JSON object')
  }
  const actual = Object.keys(args).sort()
  const allowed = [...expected].sort()
  if (actual.length !== allowed.length || actual.some((key, index) => key !== allowed[index])) {
    throw new HttpError(400, `Tool arguments must contain only: ${expected.join(', ')}`)
  }
}

function validateLimit(value) {
  if (!Number.isInteger(value) || value < 1 || value > 10) {
    throw new HttpError(400, 'Tool limit must be an integer from 1 to 10')
  }
  return value
}

function requireToolString(value, field, max) {
  if (typeof value !== 'string' || value.trim().length < 1 || value.trim().length > max) {
    throw new HttpError(400, `${field} must be a non-empty string of at most ${max} characters`)
  }
  return value.trim()
}

async function serializePosts(posts, userRepository) {
  const users = userRepository ? await userRepository.all() : []
  const namesById = new Map(users.map((user) => [user.id, user.name]))
  return posts.map((post) => ({
    id: post.id,
    title: post.title,
    content: post.content.length > CONTENT_LIMIT
      ? `${post.content.slice(0, CONTENT_LIMIT)}…`
      : post.content,
    authorName: namesById.get(post.authorId) ?? 'Unknown author',
    createdAt: post.createdAt,
    views: post.views ?? 0,
    likes: post.likes ?? 0,
    tags: post.tags ?? [],
  }))
}

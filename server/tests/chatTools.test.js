import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createChatTools } from '../services/chatTools.js'
import { createPostService } from '../services/postService.js'

const longPost = {
  id: 'post-1',
  title: 'The Garden Notebook',
  content: 'garden '.repeat(250),
  authorId: 'author-1',
  createdAt: '2026-01-02T00:00:00.000Z',
  views: 27,
  likes: 8,
  tags: ['gardening', 'notes'],
  internalField: 'must not be returned',
}

function createTools() {
  const postService = {
    getLatestPosts: async (limit) => [longPost].slice(0, limit),
    getPopularAuthors: async (limit) => [{
      authorId: 'author-1',
      name: 'Avery Writer',
      views: 27,
      likes: 8,
      score: 67,
      postCount: 1,
      posts: [{ id: 'post-1', title: 'The Garden Notebook' }],
    }].slice(0, limit),
    searchPosts: async (query, tag, limit) => query === 'garden' && tag === 'gardening'
      ? [longPost].slice(0, limit)
      : [],
    get: async (id) => {
      if (id !== longPost.id) throw Object.assign(new Error('Post not found'), { status: 404 })
      return longPost
    },
  }
  const users = {
    all: async () => [{
      id: 'author-1',
      name: 'Avery Writer',
      email: 'private@example.com',
      passwordHash: 'secret-hash',
    }],
  }
  return createChatTools(postService, users)
}

describe('chat tools', () => {
  it('gets latest posts with bounded, safe post fields', async () => {
    const tools = createTools()
    const posts = await tools.execute('getLatestPosts', { limit: 1 })
    assert.equal(posts.length, 1)
    assert.equal(posts[0].authorName, 'Avery Writer')
    assert.equal(posts[0].content.length, 1001)
    assert.deepEqual(posts[0].tags, ['gardening', 'notes'])
    assert.equal(posts[0].views, 27)
    assert.equal(posts[0].likes, 8)
    assert.equal('email' in posts[0], false)
    assert.equal('passwordHash' in posts[0], false)
    assert.equal('internalField' in posts[0], false)
  })

  it('gets popular authors without returning private account data', async () => {
    const authors = await createTools().execute('getPopularAuthors', { limit: 3 })
    assert.equal(authors[0].score, 67)
    assert.equal(authors[0].name, 'Avery Writer')
    assert.equal(authors[0].posts[0].id, 'post-1')
    assert.equal('email' in authors[0], false)
  })

  it('searches posts by text and tag', async () => {
    const posts = await createTools().execute('searchPosts', {
      query: 'garden',
      tag: 'gardening',
      limit: 5,
    })
    assert.equal(posts.length, 1)
    assert.equal(posts[0].id, 'post-1')
    assert.deepEqual(await createTools().execute('searchPosts', {
      query: 'garden',
      tag: 'cooking',
      limit: 5,
    }), [])
  })

  it('gets a post by id and truncates its content', async () => {
    const post = await createTools().execute('getPost', { id: 'post-1' })
    assert.equal(post.id, 'post-1')
    assert.equal(post.content.length, 1001)
    assert.equal(post.authorName, 'Avery Writer')
  })

  it('validates every tool argument and rejects unknown tools', async () => {
    const tools = createTools()
    const invalidCalls = [
      () => tools.execute('getLatestPosts', { limit: 11 }),
      () => tools.execute('getLatestPosts', { limit: 1, extra: true }),
      () => tools.execute('getPopularAuthors', { limit: 0 }),
      () => tools.execute('searchPosts', { query: '', tag: null, limit: 2 }),
      () => tools.execute('searchPosts', { query: 'a', tag: 4, limit: 2 }),
      () => tools.execute('searchPosts', { query: 'a', tag: null, limit: 11 }),
      () => tools.execute('getPost', { id: ' ' }),
      () => tools.execute('missingTool', {}),
    ]
    for (const call of invalidCalls) {
      await assert.rejects(call, { status: 400 })
    }
  })

  it('scores popular authors as total views plus five times likes', async () => {
    const posts = [
      { ...longPost, views: 10, likes: 2 },
      { ...longPost, id: 'post-2', views: 5, likes: 3 },
      { ...longPost, id: 'post-3', authorId: 'author-2', views: 30, likes: 0 },
    ]
    const postService = createPostService(
      { all: async () => posts },
      {
        all: async () => [
          { id: 'author-1', name: 'Avery' },
          { id: 'author-2', name: 'Jordan' },
        ],
      },
    )
    const authors = await postService.getPopularAuthors(10)
    assert.deepEqual(authors.map(({ name, score }) => ({ name, score })), [
      { name: 'Avery', score: 40 },
      { name: 'Jordan', score: 30 },
    ])
  })
})

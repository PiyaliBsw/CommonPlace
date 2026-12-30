import { JsonRepository } from './JsonRepository.js'

export function createPostRepository(directory) {
  const store = new JsonRepository(directory, 'posts.json')
  return {
    initialize: async () => {
      await store.initialize()
      await store.update((posts) => {
        if (!Array.isArray(posts)) throw new TypeError('posts.json must contain an array')
        let changed = false
        const migrated = posts.map((post) => {
          const next = {
            ...post,
            views: Number.isSafeInteger(post.views) && post.views >= 0 ? post.views : 0,
            likes: Number.isSafeInteger(post.likes) && post.likes >= 0 ? post.likes : 0,
            likedBy: Array.isArray(post.likedBy)
              ? [...new Set(post.likedBy.filter((userId) => typeof userId === 'string' && userId))]
              : [],
            tags: Array.isArray(post.tags)
              ? post.tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim()).filter(Boolean)
              : [],
          }
          if (
            next.views !== post.views ||
            next.likes !== post.likes ||
            JSON.stringify(next.likedBy) !== JSON.stringify(post.likedBy) ||
            JSON.stringify(next.tags) !== JSON.stringify(post.tags)
          ) changed = true
          return next
        })
        return { data: changed ? migrated : undefined }
      })
    },
    all: () => store.read(),
    findById: async (id) => (await store.read()).find((post) => post.id === id) ?? null,
    incrementViews: (id) =>
      store.update((posts) => {
        const index = posts.findIndex((post) => post.id === id)
        if (index < 0) return { result: null }
        const next = [...posts]
        next[index] = { ...posts[index], views: (posts[index].views ?? 0) + 1 }
        return { data: next, result: next[index] }
      }),
    addLike: (id, userId) =>
      store.update((posts) => {
        const index = posts.findIndex((post) => post.id === id)
        if (index < 0) return { result: null }
        const post = posts[index]
        const likedBy = Array.isArray(post.likedBy) ? post.likedBy : []
        if (likedBy.includes(userId)) return { result: post }
        const updated = {
          ...post,
          likes: (post.likes ?? 0) + 1,
          likedBy: [...likedBy, userId],
        }
        const next = [...posts]
        next[index] = updated
        return { data: next, result: updated }
      }),
    create: (post) =>
      store.update((posts) => {
        if (posts.some((existing) => existing.id === post.id)) return { result: false }
        return { data: [post, ...posts], result: true }
      }),
    update: (id, mutator) =>
      store.update((posts) => {
        const index = posts.findIndex((post) => post.id === id)
        if (index < 0) return { result: null }
        const updated = mutator(posts[index])
        const next = [...posts]
        next[index] = updated
        return { data: next, result: updated }
      }),
    delete: (id, beforeDelete) =>
      store.update((posts) => {
        const index = posts.findIndex((post) => post.id === id)
        if (index < 0) return { result: false }
        if (beforeDelete) beforeDelete(posts[index])
        const next = [...posts]
        next.splice(index, 1)
        return { data: next, result: true }
      }),
    replaceAll: (posts) => store.write(posts),
  }
}

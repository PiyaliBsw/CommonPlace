import { JsonRepository } from './JsonRepository.js'

export function createPostRepository(directory) {
  const store = new JsonRepository(directory, 'posts.json')
  return {
    initialize: () => store.initialize(),
    all: () => store.read(),
    findById: async (id) => (await store.read()).find((post) => post.id === id) ?? null,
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

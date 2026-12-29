import { JsonRepository } from './JsonRepository.js'

export function createUserRepository(directory) {
  const store = new JsonRepository(directory, 'users.json')
  return {
    initialize: () => store.initialize(),
    all: () => store.read(),
    findByEmail: async (email) => (await store.read()).find((user) => user.email === email) ?? null,
    findById: async (id) => (await store.read()).find((user) => user.id === id) ?? null,
    create: (user) =>
      store.update((users) => {
        if (users.some((existing) => existing.email === user.email)) return { result: false }
        return { data: [...users, user], result: true }
      }),
    replaceAll: (users) => store.write(users),
  }
}

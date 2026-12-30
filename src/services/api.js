async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  if (response.status === 204) return null
  const payload = await response.json()
  if (!response.ok) {
    const error = new Error(payload.error || 'The request could not be completed')
    error.status = response.status
    error.details = payload.details
    throw error
  }
  return payload
}

export const api = {
  me: () => request('/auth/me'),
  signup: (fields) => request('/auth/signup', { method: 'POST', body: JSON.stringify(fields) }),
  signin: (fields) => request('/auth/signin', { method: 'POST', body: JSON.stringify(fields) }),
  signout: () => request('/auth/signout', { method: 'POST' }),
  listPosts: (page = 1, limit = 6) => request(`/posts?page=${page}&limit=${limit}`),
  listMyPosts: () => request('/posts/mine'),
  getPost: (id) => request(`/posts/${encodeURIComponent(id)}`),
  likePost: (id) => request(`/posts/${encodeURIComponent(id)}/like`, { method: 'POST' }),
  createPost: (fields) => request('/posts', { method: 'POST', body: JSON.stringify(fields) }),
  updatePost: (id, fields) =>
    request(`/posts/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(fields) }),
  deletePost: (id) => request(`/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  chat: (fields) => request('/chat', { method: 'POST', body: JSON.stringify(fields) }),
}

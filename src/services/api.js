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
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.toLowerCase().includes('application/json')) {
    const error = new Error(
      `The API returned HTTP ${response.status} instead of JSON. Check that the backend is deployed and Vercel routes /api to it.`,
    )
    error.status = response.status
    throw error
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    const error = new Error('The API returned invalid JSON. Check the backend deployment logs.')
    error.status = response.status
    throw error
  }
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

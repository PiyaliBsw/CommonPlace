import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { createApp } from '../app.js'

let directory
let app
let alice
let bob
let aliceAgent
let bobAgent

before(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), 'starblogger-test-'))
  app = await createApp({ dataDirectory: directory, jwtSecret: 'test-secret', seed: false })
  aliceAgent = request.agent(app)
  bobAgent = request.agent(app)
  const aliceResponse = await aliceAgent.post('/api/auth/signup').send({
    name: 'Alice Example',
    email: 'alice@example.com',
    password: 'AlicePass123',
  })
  assert.equal(aliceResponse.status, 201)
  alice = aliceResponse.body.user
  const bobResponse = await bobAgent.post('/api/auth/signup').send({
    name: 'Bob Example',
    email: 'bob@example.com',
    password: 'BobPass1234',
  })
  assert.equal(bobResponse.status, 201)
  bob = bobResponse.body.user
  assert.notEqual(alice.id, bob.id)
})

after(async () => {
  await rm(directory, { recursive: true, force: true })
})

describe('authentication API', () => {
  it('creates an account, persists its session, and signs out', async () => {
    await request(app).get('/api/auth/me').expect(200).expect({ user: null })
    await request(app).get('/api/auth/me')
      .set('Cookie', 'blog_session=invalid-token')
      .expect(200)
      .expect({ user: null })
    const me = await aliceAgent.get('/api/auth/me')
    assert.equal(me.status, 200)
    assert.equal(me.body.user.id, alice.id)

    const signingOutAgent = request.agent(app)
    await signingOutAgent.post('/api/auth/signin')
      .send({ email: 'alice@example.com', password: 'AlicePass123' })
      .expect(200)
    await signingOutAgent.post('/api/auth/signout').expect(204)
    await signingOutAgent.get('/api/auth/me').expect(200).expect({ user: null })
  })

  it('signs in and rejects invalid credentials', async () => {
    const agent = request.agent(app)
    await agent.post('/api/auth/signin')
      .send({ email: 'alice@example.com', password: 'AlicePass123' })
      .expect(200)
    await agent.get('/api/auth/me').expect(200)
    await request(app).post('/api/auth/signin')
      .send({ email: 'alice@example.com', password: 'incorrect' })
      .expect(401)
  })

  it('validates signup and rejects duplicate email addresses', async () => {
    await request(app).post('/api/auth/signup')
      .send({ name: 'A', email: 'bad', password: 'short' })
      .expect(400)
    await request(app).post('/api/auth/signup')
      .send({ name: 'Alice Another', email: 'alice@example.com', password: 'Another123' })
      .expect(409)
  })
})

describe('post API', () => {
  let post

  it('creates, reads, edits and deletes an owned post', async () => {
    await aliceAgent.post('/api/posts')
      .send({ title: 'A thoughtful title', content: 'A little more than ten characters.' })
      .expect(201)
      .then((response) => {
        post = response.body.post
        assert.equal(post.authorId, alice.id)
        assert.ok(post.createdAt)
        assert.equal(post.updatedAt, post.createdAt)
      })

    await request(app).get(`/api/posts/${post.id}`)
      .expect(200)
      .then((response) => assert.equal(response.body.post.title, 'A thoughtful title'))
    await aliceAgent.put(`/api/posts/${post.id}`)
      .send({ title: 'An updated title', content: 'Updated content is long enough too.' })
      .expect(200)
      .then((response) => {
        assert.equal(response.body.post.title, 'An updated title')
        assert.ok(response.body.post.updatedAt)
      })
    await aliceAgent.delete(`/api/posts/${post.id}`).expect(204)
    await request(app).get(`/api/posts/${post.id}`).expect(404)
  })

  it('enforces ownership and requires authentication to write', async () => {
    const created = await aliceAgent.post('/api/posts')
      .send({ title: 'Alice private post', content: 'This content belongs to Alice.' })
      .expect(201)
    const id = created.body.post.id
    await bobAgent.put(`/api/posts/${id}`)
      .send({ title: 'Trying to change it', content: 'A different user cannot change this.' })
      .expect(403)
    await bobAgent.delete(`/api/posts/${id}`).expect(403)
    await request(app).post('/api/posts')
      .send({ title: 'Anonymous post', content: 'This is not allowed without an account.' })
      .expect(401)
    await aliceAgent.delete(`/api/posts/${id}`).expect(204)
  })

  it('lists posts newest-first with pagination and validates post input', async () => {
    await aliceAgent.post('/api/posts')
      .send({ title: 'The older page', content: 'This is an earlier story for ordering.' })
      .expect(201)
    await aliceAgent.post('/api/posts')
      .send({ title: 'The newest page', content: 'This is the most recently created story.' })
      .expect(201)
    const response = await request(app).get('/api/posts?page=1&limit=1').expect(200)
    assert.equal(response.body.pagination.limit, 1)
    assert.equal(response.body.posts.length, 1)
    assert.equal(response.body.posts[0].title, 'The newest page')
    assert.equal(response.body.pagination.total, 2)
    await request(app).get('/api/posts?page=0').expect(400)
    await aliceAgent.post('/api/posts').send({ title: '', content: 'too short' }).expect(400)
  })

  it('does not lose posts when writes arrive concurrently', async () => {
    const before = await aliceAgent.get('/api/posts/mine').expect(200)
    const writes = await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        aliceAgent.post('/api/posts').send({
          title: `Concurrent story ${index}`,
          content: 'This simultaneous write is long enough to store safely.',
        }),
      ),
    )
    assert.ok(writes.every((response) => response.status === 201))
    const mine = await aliceAgent.get('/api/posts/mine').expect(200)
    assert.equal(mine.body.posts.length, before.body.posts.length + 12)
  })
})

describe('complete author journey', () => {
  it('signs up, signs in, creates, edits, deletes, and signs out', async () => {
    const agent = request.agent(app)
    await agent.post('/api/auth/signup')
      .send({ name: 'Taylor Writer', email: 'taylor@example.com', password: 'TaylorPass123' })
      .expect(201)
    await agent.post('/api/auth/signout').expect(204)
    await agent.post('/api/auth/signin')
      .send({ email: 'taylor@example.com', password: 'TaylorPass123' })
      .expect(200)
    const created = await agent.post('/api/posts')
      .send({ title: 'A complete author journey', content: 'A story long enough to make this flow complete.' })
      .expect(201)
    const id = created.body.post.id
    await agent.put(`/api/posts/${id}`)
      .send({ title: 'A finished author journey', content: 'The edited story still has enough detail.' })
      .expect(200)
    await agent.delete(`/api/posts/${id}`).expect(204)
    await agent.post('/api/auth/signout').expect(204)
    await agent.get('/api/auth/me').expect(200).expect({ user: null })
  })
})

describe('startup demo data', () => {
  it('seeds 3 demo users and 12 posts into an empty data directory', async () => {
    const seededDirectory = await mkdtemp(path.join(os.tmpdir(), 'starblogger-seed-'))
    try {
      await writeFile(path.join(seededDirectory, 'users.json'), '')
      await writeFile(path.join(seededDirectory, 'posts.json'), '')
      const seededApp = await createApp({
        dataDirectory: seededDirectory,
        jwtSecret: 'seed-test-secret',
      })
      const posts = await request(seededApp).get('/api/posts?limit=50').expect(200)
      assert.equal(posts.body.pagination.total, 12)
      const demoLogin = await request(seededApp).post('/api/auth/signin')
        .send({ email: 'avery@example.com', password: 'AveryPass123!' })
        .expect(200)
      assert.equal(demoLogin.body.user.name, 'Avery Morgan')
      for (const [email, password] of [
        ['jordan@example.com', 'JordanPass123!'],
        ['sam@example.com', 'SamPass123!'],
      ]) {
        await request(seededApp).post('/api/auth/signin').send({ email, password }).expect(200)
      }
    } finally {
      await rm(seededDirectory, { recursive: true, force: true })
    }
  })

  it('preserves non-empty files during startup seeding', async () => {
    const existingDirectory = await mkdtemp(path.join(os.tmpdir(), 'starblogger-existing-'))
    try {
      await writeFile(path.join(existingDirectory, 'users.json'), JSON.stringify([{
        id: 'existing-user',
        name: 'Existing Writer',
        email: 'existing@example.com',
        passwordHash: 'not-used-by-this-check',
      }]))
      await writeFile(path.join(existingDirectory, 'posts.json'), JSON.stringify([{
        id: 'existing-post',
        title: 'Existing story',
        content: 'This existing data must stay in place.',
        authorId: 'existing-user',
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      }]))
      const existingApp = await createApp({
        dataDirectory: existingDirectory,
        jwtSecret: 'existing-test-secret',
      })
      const posts = await request(existingApp).get('/api/posts').expect(200)
      assert.equal(posts.body.pagination.total, 1)
      assert.equal(posts.body.posts[0].id, 'existing-post')
    } finally {
      await rm(existingDirectory, { recursive: true, force: true })
    }
  })
})

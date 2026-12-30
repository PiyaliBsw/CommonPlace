export function createPostController(postService) {
  return {
    list: async (req, res) => res.json(await postService.list(req.query)),
    get: async (req, res) => res.json(await postService.recordView(req.params.id, req.userId)),
    mine: async (req, res) => res.json({ posts: await postService.listMine(req.userId) }),
    like: async (req, res) => res.json(await postService.like(req.params.id, req.userId)),
    create: async (req, res) => {
      const post = await postService.create(req.body ?? {}, req.userId)
      res.status(201).json({ post })
    },
    update: async (req, res) => res.json({
      post: await postService.update(req.params.id, req.body ?? {}, req.userId),
    }),
    delete: async (req, res) => {
      await postService.delete(req.params.id, req.userId)
      res.status(204).end()
    },
  }
}

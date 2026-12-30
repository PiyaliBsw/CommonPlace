export function createChatController(chatService) {
  return {
    chat: async (req, res) => res.json(await chatService.answer(req.body ?? {})),
  }
}

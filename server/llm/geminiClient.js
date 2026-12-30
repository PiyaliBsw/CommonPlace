import OpenAI from 'openai'

const GEMINI_OPENAI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/'

export function createGeminiClient({
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  timeout = Number(process.env.CHAT_TIMEOUT_MS) || 45000,
  client,
} = {}) {
  if (!apiKey && !client) return null

  const gemini = client ?? new OpenAI({
    apiKey,
    baseURL: GEMINI_OPENAI_BASE_URL,
    timeout,
    maxRetries: 0,
  })

  return {
    model,
    createResponse: async ({ instructions, tools, input }, { signal } = {}) => {
      const response = await gemini.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: instructions },
          ...toChatCompletionMessages(input),
        ],
        tools: tools.map((tool) => ({
          type: 'function',
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters,
          },
        })),
        tool_choice: 'auto',
        reasoning_effort: 'low',
        max_tokens: 1200,
      }, { signal })

      return normalizeCompletion(response)
    },
  }
}

export function toChatCompletionMessages(input) {
  const messages = []
  const callsById = new Map()
  let pendingCalls = []

  const flushCalls = () => {
    if (pendingCalls.length === 0) return
    messages.push({ role: 'assistant', tool_calls: pendingCalls })
    pendingCalls = []
  }

  for (const item of input) {
    if (item.type === 'function_call') {
      const call = {
        id: item.call_id,
        type: 'function',
        function: {
          name: item.name,
          arguments: item.arguments,
        },
        ...(item.thought_signature
          ? { extra_content: { google: { thought_signature: item.thought_signature } } }
          : {}),
      }
      pendingCalls.push(call)
      callsById.set(item.call_id, call)
      continue
    }

    if (item.type === 'function_call_output') {
      flushCalls()
      const call = callsById.get(item.call_id)
      messages.push({
        role: 'tool',
        tool_call_id: item.call_id,
        ...(call ? { name: call.function.name } : {}),
        content: item.output,
      })
      continue
    }

    flushCalls()
    if (['user', 'assistant'].includes(item.role) && typeof item.content === 'string') {
      messages.push({ role: item.role, content: item.content })
    }
  }

  flushCalls()
  return messages
}

function normalizeCompletion(response) {
  const message = response?.choices?.[0]?.message
  if (!message) return { output: null }

  const calls = Array.isArray(message.tool_calls)
    ? message.tool_calls.map((call, index) => ({
      type: 'function_call',
      name: call.function?.name,
      arguments: typeof call.function?.arguments === 'string'
        ? call.function.arguments
        : JSON.stringify(call.function?.arguments ?? {}),
      call_id: call.id || `gemini-call-${index + 1}`,
      ...(call.extra_content?.google?.thought_signature
        ? { thought_signature: call.extra_content.google.thought_signature }
        : {}),
    }))
    : []

  return {
    output: calls.length > 0 ? calls : [{ type: 'message' }],
    output_text: typeof message.content === 'string' ? message.content : '',
  }
}

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createGeminiClient, toChatCompletionMessages } from '../llm/geminiClient.js'

describe('Gemini chat adapter', () => {
  it('converts tool calls and results into Gemini-compatible chat messages', () => {
    const messages = toChatCompletionMessages([
      { role: 'user', content: 'Find recent posts.' },
      {
        type: 'function_call',
        name: 'getLatestPosts',
        arguments: '{"limit":2}',
        call_id: 'call-1',
        thought_signature: 'signature-1',
      },
      {
        type: 'function_call_output',
        call_id: 'call-1',
        output: '[{"id":"post-1","title":"A story"}]',
      },
      { role: 'assistant', content: 'Here is a recent story.' },
    ])

    assert.deepEqual(messages, [
      { role: 'user', content: 'Find recent posts.' },
      {
        role: 'assistant',
        tool_calls: [{
          id: 'call-1',
          type: 'function',
          function: { name: 'getLatestPosts', arguments: '{"limit":2}' },
          extra_content: { google: { thought_signature: 'signature-1' } },
        }],
      },
      {
        role: 'tool',
        tool_call_id: 'call-1',
        name: 'getLatestPosts',
        content: '[{"id":"post-1","title":"A story"}]',
      },
      { role: 'assistant', content: 'Here is a recent story.' },
    ])
  })

  it('maps Gemini-compatible completion tool calls to the chat service format', async () => {
    let request
    const client = {
      chat: {
        completions: {
          create: async (params, options) => {
            request = { params, options }
            return {
              choices: [{
                message: {
                  content: null,
                  tool_calls: [{
                    id: 'gemini-call-1',
                    type: 'function',
                    function: {
                      name: 'getLatestPosts',
                      arguments: '{"limit":2}',
                    },
                    extra_content: { google: { thought_signature: 'signature-1' } },
                  }],
                },
              }],
            }
          },
        },
      },
    }
    const llmClient = createGeminiClient({ apiKey: 'test-key', client })
    const response = await llmClient.createResponse({
      instructions: 'Only use tool results.',
      tools: [{
        type: 'function',
        name: 'getLatestPosts',
        description: 'Get newest posts.',
        parameters: { type: 'object', properties: {} },
      }],
      input: [{ role: 'user', content: 'What is new?' }],
    }, { signal: 'abort-signal' })

    assert.equal(request.params.model, 'gemini-3.1-flash-lite')
    assert.equal(request.params.messages[0].role, 'system')
    assert.equal(request.params.tools[0].function.name, 'getLatestPosts')
    assert.equal(request.params.reasoning_effort, 'low')
    assert.equal(request.options.signal, 'abort-signal')
    assert.deepEqual(response.output, [{
      type: 'function_call',
      name: 'getLatestPosts',
      arguments: '{"limit":2}',
      call_id: 'gemini-call-1',
      thought_signature: 'signature-1',
    }])
    assert.equal(response.output_text, '')
  })

  it('returns null when the Gemini API key is missing', () => {
    assert.equal(createGeminiClient({ apiKey: '' }), null)
  })
})

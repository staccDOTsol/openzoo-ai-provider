import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_API_KEY,
  DEFAULT_BASE_URL,
  HOSTED_BASE_URL,
  createOpenZoo,
  openzoo,
} from './index';

const TEST_PROMPT = [
  { role: 'user' as const, content: [{ type: 'text' as const, text: 'hi' }] },
];

function mockChatCompletionFetch() {
  return vi.fn(async () =>
    new Response(
      JSON.stringify({
        id: 'chatcmpl-test',
        object: 'chat.completion',
        created: 1,
        model: 'z-ai/glm-5.3-flash',
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: 'hello' },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    ),
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('openzoo (default provider instance)', () => {
  it('creates a chat model when called as a function', () => {
    const model = openzoo('z-ai/glm-5.3-flash');
    expect(model.modelId).toBe('z-ai/glm-5.3-flash');
    expect(model.provider).toBe('openzoo.chat');
  });

  it('exposes chatModel, completionModel and languageModel', () => {
    expect(openzoo.chatModel('z-ai/glm-5.3-flash').provider).toBe(
      'openzoo.chat',
    );
    expect(openzoo.completionModel('z-ai/glm-5.3-flash').provider).toBe(
      'openzoo.completion',
    );
    expect(openzoo.languageModel('z-ai/glm-5.3-flash').provider).toBe(
      'openzoo.chat',
    );
  });

  it('throws for unsupported model types', () => {
    expect(() => openzoo.textEmbeddingModel('foo')).toThrow(/No embedding/);
    expect(() => openzoo.imageModel('foo')).toThrow(/No image/);
  });
});

describe('createOpenZoo configuration', () => {
  it('targets the local npx openzoo proxy by default', async () => {
    vi.stubEnv('OPENZOO_API_BASE', '');
    vi.stubEnv('OPENZOO_BASE_URL', '');
    const fetch = mockChatCompletionFetch();
    const provider = createOpenZoo({ fetch });

    await provider('z-ai/glm-5.3-flash').doGenerate({ prompt: TEST_PROMPT });

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url] = fetch.mock.calls[0] as unknown as [string];
    expect(DEFAULT_BASE_URL).toBe('http://localhost:8402/v1');
    expect(String(url)).toBe('http://localhost:8402/v1/chat/completions');
  });

  it('supports a baseURL override for the hosted gateway', async () => {
    const fetch = mockChatCompletionFetch();
    const provider = createOpenZoo({
      baseURL: `${HOSTED_BASE_URL}/`,
      fetch,
    });

    await provider('z-ai/glm-5.3-flash').doGenerate({ prompt: TEST_PROMPT });

    const [url] = fetch.mock.calls[0] as unknown as [string];
    expect(String(url)).toBe('https://api.openzoo.fun/v1/chat/completions');
  });

  it('honors OPENZOO_API_BASE, then the OPENZOO_BASE_URL alias', async () => {
    vi.stubEnv('OPENZOO_BASE_URL', 'http://localhost:9999/v1');
    let fetch = mockChatCompletionFetch();
    await createOpenZoo({ fetch })('z-ai/glm-5.3-flash').doGenerate({
      prompt: TEST_PROMPT,
    });
    expect(String((fetch.mock.calls[0] as unknown as [string])[0])).toBe(
      'http://localhost:9999/v1/chat/completions',
    );

    vi.stubEnv('OPENZOO_API_BASE', 'http://localhost:8412/v1/');
    fetch = mockChatCompletionFetch();
    await createOpenZoo({ fetch })('z-ai/glm-5.3-flash').doGenerate({
      prompt: TEST_PROMPT,
    });
    expect(String((fetch.mock.calls[0] as unknown as [string])[0])).toBe(
      'http://localhost:8412/v1/chat/completions',
    );
  });

  it('falls back to the placeholder sk-openzoo key when no key is configured', async () => {
    vi.stubEnv('OPENZOO_API_KEY', '');
    delete process.env.OPENZOO_API_KEY;

    const fetch = mockChatCompletionFetch();
    const provider = createOpenZoo({ fetch });

    await provider('z-ai/glm-5.3-flash').doGenerate({ prompt: TEST_PROMPT });

    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe(`Bearer ${DEFAULT_API_KEY}`);
  });

  it('prefers the OPENZOO_API_KEY environment variable', async () => {
    vi.stubEnv('OPENZOO_API_KEY', 'sk-from-env');

    const fetch = mockChatCompletionFetch();
    const provider = createOpenZoo({ fetch });

    await provider('z-ai/glm-5.3-flash').doGenerate({ prompt: TEST_PROMPT });

    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer sk-from-env');
  });

  it('prefers an explicit apiKey option and merges custom headers', async () => {
    const fetch = mockChatCompletionFetch();
    const provider = createOpenZoo({
      apiKey: 'sk-explicit',
      headers: { 'X-Custom': '1' },
      fetch,
    });

    await provider('z-ai/glm-5.3-flash').doGenerate({ prompt: TEST_PROMPT });

    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer sk-explicit');
    expect(headers.get('x-custom')).toBe('1');
  });
});

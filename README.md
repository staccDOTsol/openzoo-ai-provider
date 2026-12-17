<a href="https://fullstacc.fun"><img src="https://fullstacc.fun/hero.svg" alt="FullStacc Radio — Night Shift 24/7. Listen live." width="100%"></a>

▶ **[Listen live — FullStacc Radio 24/7](https://fullstacc.fun)** · [Embed the player](https://fullstacc.fun/embed) · [Stream URL](https://fullstacc.fun/stream)

---

# OpenZoo AI Provider for the Vercel AI SDK

Community provider for the [Vercel AI SDK](https://ai-sdk.dev) that gives access to
[OpenZoo](https://openzoo.fun) — pay-per-call, OpenAI-compatible inference. The
key-free path is the **local x402-paying proxy**: `npx openzoo` listens on
`http://localhost:8402/v1` and pays for each call on chain from a local burner
wallet. No account, no API key.

## Installation

```bash
npm install openzoo-ai-provider
```

## Setup

Start the proxy and fund its wallet with USDC on Solana or Base:

```bash
npx openzoo            # OpenAI-compatible endpoint on http://localhost:8402/v1
npx openzoo address    # the burner wallet to fund
```

The provider defaults to `http://localhost:8402/v1`. The proxy ignores the API
key, so the provider sends the `OPENZOO_API_KEY` environment variable if present
and otherwise the placeholder `sk-openzoo`. Nothing else to configure.

## Usage

```ts
import { openzoo } from 'openzoo-ai-provider';
import { generateText } from 'ai';

const { text } = await generateText({
  model: openzoo('z-ai/glm-5.3-flash'),
  prompt: 'Say this is a test',
});

console.log(text);
```

### Streaming

```ts
import { openzoo } from 'openzoo-ai-provider';
import { streamText } from 'ai';

const result = streamText({
  model: openzoo('z-ai/glm-5.3-flash'),
  prompt: 'Write a haiku about pay-per-call inference.',
});

for await (const chunk of result.textStream) {
  process.stdout.write(chunk);
}
```

### Hosted gateway

`https://api.openzoo.fun/v1` answers HTTP 402 unless the caller pays x402 (which
a plain client cannot do) or presents an OpenZoo subscription key
(`ozk_live_...`). If you hold one, either set the environment:

```bash
export OPENZOO_API_BASE=https://api.openzoo.fun/v1   # alias: OPENZOO_BASE_URL
export OPENZOO_API_KEY=ozk_live_...
```

or configure it explicitly:

```ts
import { createOpenZoo, HOSTED_BASE_URL } from 'openzoo-ai-provider';

const openzoo = createOpenZoo({
  baseURL: HOSTED_BASE_URL,
  apiKey: 'ozk_live_...',
  headers: { 'X-Custom': 'value' },
});
```

## Available Models

The model list is free to read from the proxy or the hosted gateway:

```bash
curl http://localhost:8402/v1/models
curl https://api.openzoo.fun/v1/models
```

`z-ai/glm-5.3-flash` is a good default. Any model ID returned by `/v1/models`
can be passed as a plain string.

## License

MIT

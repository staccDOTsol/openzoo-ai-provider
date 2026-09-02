import {
  OpenAICompatibleChatLanguageModel,
  OpenAICompatibleCompletionLanguageModel,
} from '@ai-sdk/openai-compatible';
import type { LanguageModelV2, ProviderV2 } from '@ai-sdk/provider';
import {
  withoutTrailingSlash,
  type FetchFunction,
} from '@ai-sdk/provider-utils';

export type OpenZooChatModelId = 'z-ai/glm-5.3-flash' | (string & {});

export interface OpenZooProviderSettings {
  /**
  API key sent as the Bearer token. The local `npx openzoo` proxy ignores it,
  so it defaults to the `OPENZOO_API_KEY` environment variable, falling back
  to the placeholder `'sk-openzoo'`. Set it to an OpenZoo subscription key
  (`ozk_live_...`) when targeting the hosted gateway.
  */
  apiKey?: string;

  /**
  Base URL for API calls. Defaults to the `OPENZOO_API_BASE` environment
  variable (alias `OPENZOO_BASE_URL`), falling back to the local `npx openzoo`
  proxy `http://localhost:8402/v1`, which pays each call over x402 from a
  local burner wallet. The hosted gateway `https://api.openzoo.fun/v1` answers
  402 unless the caller pays x402 or presents a subscription key.
  */
  baseURL?: string;

  /**
  Custom headers to include in requests.
  */
  headers?: Record<string, string>;

  /**
  Custom fetch implementation.
  */
  fetch?: FetchFunction;
}

export interface OpenZooProvider extends ProviderV2 {
  /**
  Creates a chat model for text generation.
  */
  (modelId: OpenZooChatModelId): LanguageModelV2;

  /**
  Creates a chat model for text generation.
  */
  chatModel(modelId: OpenZooChatModelId): LanguageModelV2;

  /**
  Creates a completion model for text generation.
  */
  completionModel(modelId: OpenZooChatModelId): LanguageModelV2;

  /**
  Creates a language model for text generation (alias of `chatModel`).
  */
  languageModel(modelId: OpenZooChatModelId): LanguageModelV2;
}

/**
The local `npx openzoo` proxy: OpenAI-compatible, pays each call over x402
from a local burner wallet, ignores the API key. This is the key-free path.
*/
export const DEFAULT_BASE_URL = 'http://localhost:8402/v1';
/**
The hosted gateway. Answers 402 unless the caller pays x402 or presents an
OpenZoo subscription key (`ozk_live_...`). Only `/models` is free to read.
*/
export const HOSTED_BASE_URL = 'https://api.openzoo.fun/v1';
export const DEFAULT_API_KEY = 'sk-openzoo';

// Guarded access so the provider also works in non-Node runtimes.
function env(): Record<string, string | undefined> | undefined {
  return typeof globalThis.process !== 'undefined'
    ? globalThis.process.env
    : undefined;
}

function loadOpenZooApiKey(apiKey: string | undefined): string {
  if (apiKey != null) return apiKey;
  return env()?.OPENZOO_API_KEY || DEFAULT_API_KEY;
}

function loadOpenZooBaseURL(baseURL: string | undefined): string {
  if (baseURL != null) return baseURL;
  const e = env();
  return e?.OPENZOO_API_BASE || e?.OPENZOO_BASE_URL || DEFAULT_BASE_URL;
}

export function createOpenZoo(
  options: OpenZooProviderSettings = {},
): OpenZooProvider {
  const baseURL = withoutTrailingSlash(loadOpenZooBaseURL(options.baseURL))!;

  const getHeaders = () => ({
    Authorization: `Bearer ${loadOpenZooApiKey(options.apiKey)}`,
    ...options.headers,
  });

  const getCommonModelConfig = (modelType: string) => ({
    provider: `openzoo.${modelType}`,
    url: ({ path }: { path: string }) => `${baseURL}${path}`,
    headers: getHeaders,
    fetch: options.fetch,
  });

  const createChatModel = (modelId: OpenZooChatModelId) =>
    new OpenAICompatibleChatLanguageModel(modelId, getCommonModelConfig('chat'));

  const createCompletionModel = (modelId: OpenZooChatModelId) =>
    new OpenAICompatibleCompletionLanguageModel(
      modelId,
      getCommonModelConfig('completion'),
    );

  const provider = (modelId: OpenZooChatModelId) => createChatModel(modelId);

  provider.chatModel = createChatModel;
  provider.completionModel = createCompletionModel;
  provider.languageModel = createChatModel;
  provider.textEmbeddingModel = (modelId: string) => {
    throw new Error(
      `No embedding model available for OpenZoo provider (requested: ${modelId})`,
    );
  };
  provider.imageModel = (modelId: string) => {
    throw new Error(
      `No image model available for OpenZoo provider (requested: ${modelId})`,
    );
  };

  return provider as OpenZooProvider;
}

/**
Default OpenZoo provider instance, pointed at the local `npx openzoo` proxy
`http://localhost:8402/v1` (override with `OPENZOO_API_BASE`). No account, no
API key — the proxy pays each call over x402; the key defaults to the
`OPENZOO_API_KEY` environment variable or the placeholder `'sk-openzoo'`.
*/
export const openzoo = createOpenZoo();

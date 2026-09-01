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
  API key sent as the Bearer token. OpenZoo does not require signup — any
  value is accepted. Defaults to the `OPENZOO_API_KEY` environment variable,
  falling back to the literal `'sk-openzoo'`.
  */
  apiKey?: string;

  /**
  Base URL for API calls. Defaults to the hosted endpoint
  `https://api.openzoo.fun/v1`. Point it at `http://localhost:8402/v1` to use
  the local gateway started with `npx openzoo`.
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

export const DEFAULT_BASE_URL = 'https://api.openzoo.fun/v1';
export const DEFAULT_API_KEY = 'sk-openzoo';

function loadOpenZooApiKey(apiKey: string | undefined): string {
  if (apiKey != null) return apiKey;

  // Guarded access so the provider also works in non-Node runtimes.
  const env =
    typeof globalThis.process !== 'undefined'
      ? globalThis.process.env
      : undefined;

  return env?.OPENZOO_API_KEY ?? DEFAULT_API_KEY;
}

export function createOpenZoo(
  options: OpenZooProviderSettings = {},
): OpenZooProvider {
  const baseURL = withoutTrailingSlash(options.baseURL ?? DEFAULT_BASE_URL)!;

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
Default OpenZoo provider instance, pointed at the hosted endpoint
`https://api.openzoo.fun/v1`. No signup required — the API key defaults to
the `OPENZOO_API_KEY` environment variable or the literal `'sk-openzoo'`.
*/
export const openzoo = createOpenZoo();

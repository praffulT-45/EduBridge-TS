import { LLM_PROVIDER, LLM_API_KEY, LLM_MODEL } from '../config';

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMOptions {
  temperature?: number;
  maxTokens?: number;
  model?: string;
}

export interface LLMProvider {
  complete(messages: LLMMessage[], options?: LLMOptions): Promise<string>;
  stream(messages: LLMMessage[], options?: LLMOptions): AsyncGenerator<string>;
}

const DEFAULT_MODELS: Record<string, string> = {
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  gemini: 'gemini-2.0-flash',
};

let _provider: LLMProvider | null = null;

export async function getProvider(): Promise<LLMProvider> {
  if (_provider) return _provider;

  const model = LLM_MODEL || DEFAULT_MODELS[LLM_PROVIDER] || DEFAULT_MODELS.openai;

  switch (LLM_PROVIDER) {
    case 'anthropic': {
      const { AnthropicProvider } = await import('./providers/anthropic');
      _provider = new AnthropicProvider(LLM_API_KEY, model);
      break;
    }
    case 'gemini': {
      const { GeminiProvider } = await import('./providers/gemini');
      _provider = new GeminiProvider(LLM_API_KEY, model);
      break;
    }
    default: {
      const { OpenAIProvider } = await import('./providers/openai');
      _provider = new OpenAIProvider(LLM_API_KEY, model);
      break;
    }
  }

  return _provider;
}

export function resetProvider() {
  _provider = null;
}

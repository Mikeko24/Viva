import type { Provider } from '../../domain/types';

export type ModelOption = { id: string; label: string };

// Provider availability and free quotas can change; Test connection checks the selected model.
export const modelOptions: Record<Provider, readonly ModelOption[]> = {
  gemini: [
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite · free tier' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash · free tier' },
  ],
  openrouter: [
    { id: 'google/gemma-4-26b-a4b-it:free', label: 'Gemma 4 26B A4B · free' },
    { id: 'google/gemma-4-31b-it:free', label: 'Gemma 4 31B · free' },
    { id: 'google/gemma-3-27b-it:free', label: 'Gemma 3 27B · free' },
  ],
  groq: [
    { id: 'openai/gpt-oss-120b', label: 'GPT OSS 120B · free tier available' },
    { id: 'openai/gpt-oss-20b', label: 'GPT OSS 20B · free tier available' },
  ],
  cloudflare: [{ id: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', label: 'Llama 3.3 70B · daily allocation' }, { id: '@cf/meta/llama-3.1-8b-instruct-fp8-fast', label: 'Llama 3.1 8B' }],
  nvidia: [{ id: 'meta/llama-3.3-70b-instruct', label: 'Llama 3.3 70B · developer access' }],
  huggingface: [{ id: 'openai/gpt-oss-120b', label: 'GPT OSS 120B · credits apply' }],
  cerebras: [{ id: 'gpt-oss-120b', label: 'GPT OSS 120B · plan dependent' }],
  mistral: [{ id: 'mistral-small-latest', label: 'Mistral Small · paid API' }],
  custom: [],
};

export const modelDefaults: Record<Provider, string> = {
  gemini: modelOptions.gemini[0].id,
  openrouter: modelOptions.openrouter[0].id,
  groq: modelOptions.groq[0].id,
  cloudflare: modelOptions.cloudflare[0].id,
  nvidia: modelOptions.nvidia[0].id,
  huggingface: modelOptions.huggingface[0].id,
  cerebras: modelOptions.cerebras[0].id,
  mistral: modelOptions.mistral[0].id,
  custom: '',
};

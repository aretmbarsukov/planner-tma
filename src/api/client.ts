import { getWebApp } from '../tma/webApp';
import type { Idea, IdeaInput, IdeaResult, Project, ProjectContext, ProjectResult, StateResponse } from './types';

const BASE_URL = (import.meta.env.VITE_API_URL || 'https://idea-vault-bot.onrender.com').replace(/\/+$/, '');

// The free server sleeps and may need about a minute to answer the first request
const READ_TIMEOUT_MS = 75_000;
// Gemini may try several models one after another
const AI_TIMEOUT_MS = 180_000;
const RETRY_DELAYS_MS = [1_500, 4_000, 8_000];
const GATEWAY_STATUSES = new Set([502, 503, 504]);

export class ApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
  get isAuth(): boolean {
    return this.code.startsWith('auth_');
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  json?: unknown;
  audio?: Blob;
  timeoutMs?: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function createRequestId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** One attempt. Returns null when the failure is temporary and the request may be repeated. */
async function attempt<T>(url: string, init: RequestInit, timeoutMs: number): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const body: unknown = await res.json().catch(() => undefined);
    if (res.ok && body !== undefined) return body as T;
    const error = (body as { error?: { code?: string; message?: string } } | undefined)?.error;
    if (error?.code && error.message) throw new ApiError(error.code, error.message);
    if (res.ok || GATEWAY_STATUSES.has(res.status)) return null;
    throw new ApiError('http', `Сервер відповів помилкою ${res.status}.`);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (controller.signal.aborted) throw new ApiError('timeout', 'Сервер не відповів вчасно. Спробуй ще раз.');
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function request<T>(path: string, { method = 'GET', json, audio, timeoutMs = READ_TIMEOUT_MS }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Authorization: `tma ${getWebApp()?.initData ?? ''}` };
  // The same ID on every retry lets the server return the first result instead of repeating the action
  if (method === 'POST') headers['X-Request-Id'] = createRequestId();
  if (audio) headers['Content-Type'] = audio.type;
  else if (json !== undefined) headers['Content-Type'] = 'application/json';
  const init: RequestInit = { method, headers, body: audio ?? (json === undefined ? undefined : JSON.stringify(json)) };

  for (let i = 0; ; i += 1) {
    const result = await attempt<T>(`${BASE_URL}${path}`, init, timeoutMs);
    if (result !== null) return result;
    if (i >= RETRY_DELAYS_MS.length) throw new ApiError('network', 'Немає зв\'язку із сервером. Перевір інтернет і спробуй ще раз.');
    await sleep(RETRY_DELAYS_MS[i]);
  }
}

const post = <T>(path: string, json: unknown = {}) => request<T>(path, { method: 'POST', json, timeoutMs: AI_TIMEOUT_MS });
const patch = <T>(path: string, json: unknown) => request<T>(path, { method: 'PATCH', json });
const ideaInput = (path: string, input: IdeaInput) =>
  'audio' in input
    ? request<IdeaResult>(path, { method: 'POST', audio: input.audio, timeoutMs: AI_TIMEOUT_MS })
    : post<IdeaResult>(path, input);

export const api = {
  state: (rev?: string) => request<StateResponse>(`/api/state${rev ? `?rev=${encodeURIComponent(rev)}` : ''}`),
  search: (q: string) => request<{ ids: number[] }>(`/api/search?q=${encodeURIComponent(q)}`),

  idea: (id: number) => request<{ idea: Idea }>(`/api/ideas/${id}`),
  randomIdea: () => request<{ idea: Idea | null }>('/api/ideas/random'),
  capture: (input: IdeaInput) => ideaInput('/api/ideas', input),
  extend: (id: number, input: IdeaInput) => ideaInput(`/api/ideas/${id}/extend`, input),
  save: (id: number, target: { projectId: number } | { newProject: string }) => post<IdeaResult>(`/api/ideas/${id}/save`, target),
  adapt: (id: number, projectId: number) => post<IdeaResult>(`/api/ideas/${id}/adapt`, { projectId }),
  prompt: (id: number) => post<{ prompt: string }>(`/api/ideas/${id}/prompt`),
  setStatus: (id: number, status: 'active' | 'done') => patch<{ idea: Idea }>(`/api/ideas/${id}`, { status }),
  move: (id: number, projectId: number) => patch<{ idea: Idea }>(`/api/ideas/${id}`, { projectId }),
  deleteIdea: (id: number) => request<{ ok: true }>(`/api/ideas/${id}`, { method: 'DELETE' }),

  createProject: (name: string) => post<ProjectResult>('/api/projects', { name }),
  setProjectStatus: (id: number, status: Project['status']) => patch<{ project: Project }>(`/api/projects/${id}`, { status }),
  setProjectContext: (id: number, context: ProjectContext) => patch<{ project: Project }>(`/api/projects/${id}`, { context }),
  linkGithub: (id: number, url?: string) => post<ProjectResult>(`/api/projects/${id}/github`, url === undefined ? {} : { url }),
  deleteProject: (id: number) => request<{ ok: true }>(`/api/projects/${id}`, { method: 'DELETE' }),

  sendExport: () => post<{ ok: true }>('/api/export'),
  sendBackup: () => post<{ ok: true }>('/api/backup'),
};

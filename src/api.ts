import type {FeedbackItem, FeedbackPriority, FeedbackType} from './types';

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(url: string, token: string, options: {method?: string; body?: unknown} = {}): Promise<T> {
  const response = await fetch(url, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body !== undefined ? {'Content-Type': 'application/json'} : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : 'Request failed.',
      response.status,
      typeof data.code === 'string' ? data.code : undefined,
    );
  }
  return data as T;
}

export const api = {
  getClientFeedback: (token: string, demoId: string) =>
    request<{feedback: FeedbackItem[]}>(`/api/client/feedback?demoId=${encodeURIComponent(demoId)}`, token),
  submitClientFeedback: (
    token: string,
    payload: {demoId: string; type: FeedbackType; section: string; priority: FeedbackPriority; message: string},
  ) => request<{item: FeedbackItem}>('/api/client/feedback', token, {method: 'POST', body: payload}),
};

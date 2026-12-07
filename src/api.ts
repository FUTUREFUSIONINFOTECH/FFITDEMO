import type {
  AccessAuditEntry,
  AdminDemoItem,
  BuiltinTemplateId,
  ClientAccount,
  ClientSession,
  DemoCatalogItem,
  DemoCategory,
  FeedbackItem,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackType,
  LaunchDemoResponse,
  PhoneAccessRequest,
  PreviewMode,
} from './types';

export class ApiError extends Error {
  status: number;
  code?: string;
  expiredAt?: number;
  companyName?: string;

  constructor(
    message: string,
    status: number,
    extras?: {code?: string; expiredAt?: number; companyName?: string},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = extras?.code;
    this.expiredAt = extras?.expiredAt;
    this.companyName = extras?.companyName;
  }
}

async function request<T>(
  url: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : 'Request failed.',
      res.status,
      {
        code: typeof data.code === 'string' ? data.code : undefined,
        expiredAt: typeof data.expiredAt === 'number' ? data.expiredAt : undefined,
        companyName: typeof data.companyName === 'string' ? data.companyName : undefined,
      },
    );
  }
  return data as T;
}

export const api = {
  getPublicCatalog: () => request<{demos: DemoCatalogItem[]}>('/api/demos/catalog'),

  // Client Auth
  clientLoginWithPassword: (userId: string, password: string) =>
    request<ClientSession>('/api/client/login', {
      method: 'POST',
      body: {userId, password},
    }),

  clientRequestReviewerAccess: (userId: string, requesterName: string, phone: string) =>
    request<{request?: PhoneAccessRequest; alreadyApproved?: boolean; message: string}>(
      '/api/client/access-requests',
      {
        method: 'POST',
        body: {userId, requesterName, phone},
      },
    ),

  clientRequestOtp: (phone: string) =>
    request<{
      sent: boolean;
      maskedPhone: string;
      seatName: string;
      demoOtpPreview: string;
      expiresInSeconds: number;
    }>('/api/client/otp/request', {
      method: 'POST',
      body: {phone},
    }),

  clientVerifyOtp: (phone: string, otp: string) =>
    request<ClientSession>('/api/client/otp/verify', {
      method: 'POST',
      body: {phone, otp},
    }),

  // Client Workspace
  getClientDemos: (token: string) =>
    request<{demos: DemoCatalogItem[]; client: ClientAccount}>('/api/client/demos', {token}),

  launchDemo: (token: string, demoId: string) =>
    request<LaunchDemoResponse>(`/api/client/demos/${encodeURIComponent(demoId)}/launch`, {token}),

  getClientFeedback: (token: string, demoId?: string) =>
    request<{feedback: FeedbackItem[]}>(
      demoId ? `/api/client/feedback?demoId=${encodeURIComponent(demoId)}` : '/api/client/feedback',
      {token},
    ),

  submitClientFeedback: (
    token: string,
    payload: {
      demoId: string;
      type: FeedbackType;
      section: string;
      priority: FeedbackPriority;
      message: string;
    },
  ) =>
    request<{item: FeedbackItem}>('/api/client/feedback', {
      method: 'POST',
      token,
      body: payload,
    }),

  // Super Admin Auth
  getAdminStatus: () => request<{claimed: boolean; usesEnvPasscode: boolean}>('/api/admin/status'),

  claimAdminPasscode: (passcode: string) =>
    request<{token: string}>('/api/admin/claim', {
      method: 'POST',
      body: {passcode},
    }),

  loginAdmin: (passcode: string) =>
    request<{token: string}>('/api/admin/login', {
      method: 'POST',
      body: {passcode},
    }),

  // Super Admin Operations
  getAdminOverview: (token: string) =>
    request<{
      demos: AdminDemoItem[];
      clients: ClientAccount[];
      accessRequests: PhoneAccessRequest[];
      feedback: FeedbackItem[];
      auditLogs: AccessAuditEntry[];
    }>('/api/admin/overview', {token}),

  approveAccessRequest: (token: string, requestId: string) =>
    request<{request: PhoneAccessRequest; client: ClientAccount; issuedOtp: string}>(
      `/api/admin/access-requests/${encodeURIComponent(requestId)}/approve`,
      {method: 'POST', token},
    ),

  rejectAccessRequest: (token: string, requestId: string) =>
    request<{request: PhoneAccessRequest}>(
      `/api/admin/access-requests/${encodeURIComponent(requestId)}/reject`,
      {method: 'POST', token},
    ),

  issueSeatOtp: (token: string, clientId: string, seatId: string) =>
    request<{issuedOtp: string; phone: string; expiresAt: number}>(
      `/api/admin/clients/${encodeURIComponent(clientId)}/seats/${encodeURIComponent(seatId)}/issue-otp`,
      {method: 'POST', token},
    ),

  removeClientSeat: (token: string, clientId: string, seatId: string) =>
    request<{client: ClientAccount}>(
      `/api/admin/clients/${encodeURIComponent(clientId)}/seats/${encodeURIComponent(seatId)}`,
      {method: 'DELETE', token},
    ),

  killClientSessions: (token: string, clientId: string) =>
    request<{client: ClientAccount}>(
      `/api/admin/clients/${encodeURIComponent(clientId)}/kill-sessions`,
      {method: 'POST', token},
    ),

  regenerateClientCredentials: (token: string, clientId: string) =>
    request<{
      client: ClientAccount;
      issuedCredentials: {userId: string; password: string; phone: string; expiresAt: number};
    }>(`/api/admin/clients/${encodeURIComponent(clientId)}/regenerate`, {
      method: 'POST',
      token,
    }),

  createDemo: (
    token: string,
    payload: {
      title: string;
      category: DemoCategory;
      summary: string;
      sourceUrl: string;
      previewMode: PreviewMode;
      builtinTemplateId?: BuiltinTemplateId;
      techStack: string[];
    },
  ) =>
    request<{demo: AdminDemoItem}>('/api/admin/demos', {
      method: 'POST',
      token,
      body: payload,
    }),

  updateDemo: (
    token: string,
    id: string,
    payload: {active?: boolean; title?: string; summary?: string; sourceUrl?: string},
  ) =>
    request<{demo: AdminDemoItem}>(`/api/admin/demos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: payload,
    }),

  deleteDemo: (token: string, id: string) =>
    request<{deletedId: string}>(`/api/admin/demos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    }),

  createClient: (
    token: string,
    payload: {
      companyName: string;
      contactName: string;
      phone: string;
      userId?: string;
      password?: string;
      assignedDemoIds: string[];
      expiryDays: number;
    },
  ) =>
    request<{
      client: ClientAccount;
      issuedCredentials: {userId: string; password: string; phone: string; expiresAt: number};
    }>('/api/admin/clients', {
      method: 'POST',
      token,
      body: payload,
    }),

  updateClient: (
    token: string,
    id: string,
    payload: {
      active?: boolean;
      assignedDemoIds?: string[];
      extendDays?: number;
      expireNow?: boolean;
      resetPassword?: boolean;
    },
  ) =>
    request<{client: ClientAccount; resetPassword?: string}>(
      `/api/admin/clients/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        token,
        body: payload,
      },
    ),

  updateFeedback: (
    token: string,
    id: string,
    payload: {status?: FeedbackStatus; adminReply?: string},
  ) =>
    request<{item: FeedbackItem}>(`/api/admin/feedback/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: payload,
    }),
};

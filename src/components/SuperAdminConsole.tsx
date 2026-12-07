import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {
  Activity,
  Check,
  Clock,
  Copy,
  FolderPlus,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PauseCircle,
  PhoneCall,
  PlayCircle,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {api} from '../api';
import type {
  AccessAuditEntry,
  AdminDemoItem,
  BuiltinTemplateId,
  ClientAccount,
  DemoCategory,
  FeedbackItem,
  FeedbackStatus,
  PhoneAccessRequest,
  PreviewMode,
} from '../types';

interface Props {
  adminToken: string | null;
  onAdminLogin: (token: string) => void;
  onAdminLogout: () => void;
  onCatalogChanged: () => void;
}

const CATEGORIES: DemoCategory[] = [
  'Builders & Real Estate',
  'Healthcare & Clinics',
  'E-Commerce & Retail',
  'Automotive & Mobility',
  'Enterprise SaaS',
  'Custom Web App',
];

export function SuperAdminConsole({
  adminToken,
  onAdminLogin,
  onAdminLogout,
  onCatalogChanged,
}: Props) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [claimed, setClaimed] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<'overview' | 'requests' | 'clients' | 'demos' | 'feedback'>('requests');
  const [demos, setDemos] = useState<AdminDemoItem[]>([]);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [accessRequests, setAccessRequests] = useState<PhoneAccessRequest[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AccessAuditEntry[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [adminActionMessage, setAdminActionMessage] = useState<string | null>(null);

  // Create Client State (Default 5 days)
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [customUserId, setCustomUserId] = useState('');
  const [customPassword, setCustomPassword] = useState('');
  const [expiryDays, setExpiryDays] = useState(5);
  const [assignedDemoIds, setAssignedDemoIds] = useState<string[]>([]);
  const [creatingClient, setCreatingClient] = useState(false);
  const [clientFormError, setClientFormError] = useState<string | null>(null);
  const [issuedCard, setIssuedCard] = useState<{
    company: string;
    userId: string;
    password: string;
    phone: string;
    expiresAt: number;
  } | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Issued OTP Banner for Admin to send to reviewer
  const [issuedOtpBanner, setIssuedOtpBanner] = useState<{
    name: string;
    phone: string;
    otp: string;
  } | null>(null);

  // Edit Client Demo Assignments
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [editingDemos, setEditingDemos] = useState<string[]>([]);

  // Push Demo State
  const [demoTitle, setDemoTitle] = useState('');
  const [demoCategory, setDemoCategory] = useState<DemoCategory>('Builders & Real Estate');
  const [demoPreviewMode, setDemoPreviewMode] = useState<PreviewMode>('external');
  const [demoTemplateId, setDemoTemplateId] = useState<BuiltinTemplateId>('builders');
  const [demoSourceUrl, setDemoSourceUrl] = useState('');
  const [demoTechStack, setDemoTechStack] = useState('React, TypeScript, Multi-Device Frame');
  const [demoSummary, setDemoSummary] = useState('');
  const [creatingDemo, setCreatingDemo] = useState(false);
  const [demoFormError, setDemoFormError] = useState<string | null>(null);

  // Feedback Filter & Replies
  const [fbFilter, setFbFilter] = useState<'all' | FeedbackStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingFeedbackId, setSavingFeedbackId] = useState<string | null>(null);

  const loadOverview = useCallback(
    async (token: string) => {
      setLoadingData(true);
      try {
        const data = await api.getAdminOverview(token);
        setDemos(data.demos);
        setClients(data.clients);
        setAccessRequests(data.accessRequests);
        setFeedback(data.feedback);
        setAuditLogs(data.auditLogs);
        setAssignedDemoIds((prev) => (prev.length > 0 ? prev : data.demos[0] ? [data.demos[0].id] : []));
        setReplyDrafts((prev) => {
          const next = {...prev};
          for (const item of data.feedback) {
            if (next[item.id] === undefined) {
              next[item.id] = item.adminReply || '';
            }
          }
          return next;
        });
      } catch {
        onAdminLogout();
      } finally {
        setLoadingData(false);
      }
    },
    [onAdminLogout],
  );

  useEffect(() => {
    if (adminToken) {
      loadOverview(adminToken);
      return;
    }
    setStatusLoading(true);
    api
      .getAdminStatus()
      .then((s) => setClaimed(s.claimed))
      .catch(() => setClaimed(true))
      .finally(() => setStatusLoading(false));
  }, [adminToken, loadOverview]);

  const handleAdminAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = claimed
        ? await api.loginAdmin(passcode)
        : await api.claimAdminPasscode(passcode);
      setPasscode('');
      onAdminLogin(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-700">
              <Shield className="w-4 h-4" />
              Future Fusions Infotech · Super Admin
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {statusLoading
                ? 'Checking Console Setup...'
                : claimed
                  ? 'Sign In to Admin Workspace'
                  : 'Set Up Super Admin Passcode'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {claimed
                ? 'Enter your Super Admin passcode to approve reviewer phone requests, issue 5-day IDs, and manage demos.'
                : 'First-run setup: create a Super Admin passcode to protect Future Fusions Infotech demo links and client access.'}
            </p>
          </div>

          {!statusLoading && (
            <form onSubmit={handleAdminAuth} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {claimed ? 'Super Admin Passcode' : 'Create Super Admin Passcode (min 4 characters)'}
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter passcode"
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
              {authError && <p className="text-xs text-rose-600">{authError}</p>}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                <KeyRound className="w-4 h-4" />
                {authSubmitting
                  ? 'Verifying...'
                  : claimed
                    ? 'Enter Super Admin Console'
                    : 'Claim & Enter Console'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const now = Date.now();
  const activeClientsCount = clients.filter((c) => c.active && c.expiresAt > now).length;
  const pendingRequestsCount = accessRequests.filter((r) => r.status === 'pending').length;
  const pendingFeedbackCount = feedback.filter((f) => f.status !== 'completed').length;

  const handleToggleAssignDemo = (demoId: string) => {
    setAssignedDemoIds((prev) =>
      prev.includes(demoId) ? prev.filter((id) => id !== demoId) : [...prev, demoId],
    );
  };

  const handleCreateClient = async (e: FormEvent) => {
    e.preventDefault();
    setClientFormError(null);
    setCreatingClient(true);
    try {
      const res = await api.createClient(adminToken, {
        companyName,
        contactName: contactName || companyName,
        phone,
        userId: customUserId.trim() || undefined,
        password: customPassword.trim() || undefined,
        assignedDemoIds,
        expiryDays,
      });
      setClients((prev) => [res.client, ...prev]);
      setIssuedCard({
        company: res.client.companyName,
        userId: res.issuedCredentials.userId,
        password: res.issuedCredentials.password,
        phone: res.issuedCredentials.phone,
        expiresAt: res.issuedCredentials.expiresAt,
      });
      setCopiedInvite(false);
      setCompanyName('');
      setContactName('');
      setPhone('');
      setCustomUserId('');
      setCustomPassword('');
    } catch (err) {
      setClientFormError(err instanceof Error ? err.message : 'Unable to create client.');
    } finally {
      setCreatingClient(false);
    }
  };

  const copyInviteText = () => {
    if (!issuedCard) return;
    const text = [
      `Future Fusions Infotech — Private Demo Access (${issuedCard.company})`,
      `Portal URL: ${window.location.origin}`,
      `Primary User ID & Password: ${issuedCard.userId} / ${issuedCard.password}`,
      `Valid For: 5 Days (Until ${new Date(issuedCard.expiresAt).toLocaleDateString()})`,
      `Limit: Max 3 users (1 Primary + 2 Approved Phone OTP Reviewers)`,
    ].join('\n');
    navigator.clipboard.writeText(text).then(() => setCopiedInvite(true)).catch(() => {});
  };

  const handleApproveRequest = async (reqItem: PhoneAccessRequest) => {
    setAdminActionMessage(null);
    try {
      const res = await api.approveAccessRequest(adminToken, reqItem.id);
      setAccessRequests((prev) => prev.map((r) => (r.id === reqItem.id ? res.request : r)));
      setClients((prev) => prev.map((c) => (c.id === res.client.id ? res.client : c)));
      setIssuedOtpBanner({
        name: reqItem.requesterName,
        phone: reqItem.phone,
        otp: res.issuedOtp,
      });
    } catch (err) {
      setAdminActionMessage(err instanceof Error ? err.message : 'Could not approve request.');
    }
  };

  const handleRejectRequest = async (reqId: string) => {
    const res = await api.rejectAccessRequest(adminToken, reqId);
    setAccessRequests((prev) => prev.map((r) => (r.id === reqId ? res.request : r)));
  };

  const handleIssueSeatOtp = async (client: ClientAccount, seatId: string, seatName: string, seatPhone: string) => {
    const res = await api.issueSeatOtp(adminToken, client.id, seatId);
    setIssuedOtpBanner({name: seatName, phone: seatPhone, otp: res.issuedOtp});
  };

  const handleRemoveSeat = async (clientId: string, seatId: string) => {
    const res = await api.removeClientSeat(adminToken, clientId, seatId);
    setClients((prev) => prev.map((c) => (c.id === clientId ? res.client : c)));
  };

  const handleKillSessions = async (clientId: string) => {
    const res = await api.killClientSessions(adminToken, clientId);
    setClients((prev) => prev.map((c) => (c.id === clientId ? res.client : c)));
    setAdminActionMessage('Active viewer sessions terminated.');
  };

  const handleRegenerateId = async (client: ClientAccount) => {
    const res = await api.regenerateClientCredentials(adminToken, client.id);
    setClients((prev) => prev.map((c) => (c.id === client.id ? res.client : c)));
    setIssuedCard({
      company: client.companyName,
      userId: res.issuedCredentials.userId,
      password: res.issuedCredentials.password,
      phone: res.issuedCredentials.phone,
      expiresAt: res.issuedCredentials.expiresAt,
    });
    setCopiedInvite(false);
  };

  const handleCreateDemo = async (e: FormEvent) => {
    e.preventDefault();
    setDemoFormError(null);
    setCreatingDemo(true);
    try {
      const res = await api.createDemo(adminToken, {
        title: demoTitle,
        category: demoCategory,
        previewMode: demoPreviewMode,
        builtinTemplateId: demoPreviewMode === 'builtin' ? demoTemplateId : undefined,
        sourceUrl: demoSourceUrl,
        techStack: demoTechStack.split(',').map((s) => s.trim()).filter(Boolean),
        summary: demoSummary,
      });
      setDemos((prev) => [res.demo, ...prev]);
      setDemoTitle('');
      setDemoSourceUrl('');
      setDemoSummary('');
      onCatalogChanged();
    } catch (err) {
      setDemoFormError(err instanceof Error ? err.message : 'Unable to push demo.');
    } finally {
      setCreatingDemo(false);
    }
  };

  const handleSaveClientDemos = async (clientId: string) => {
    const res = await api.updateClient(adminToken, clientId, {assignedDemoIds: editingDemos});
    setClients((prev) => prev.map((c) => (c.id === clientId ? res.client : c)));
    setEditingClientId(null);
  };

  const handleClientAction = async (
    client: ClientAccount,
    patch: {active?: boolean; extendDays?: number; expireNow?: boolean; resetPassword?: boolean},
  ) => {
    const res = await api.updateClient(adminToken, client.id, patch);
    setClients((prev) => prev.map((c) => (c.id === client.id ? res.client : c)));
    if (res.resetPassword) {
      setIssuedCard({
        company: client.companyName,
        userId: client.userId,
        password: res.resetPassword,
        phone: client.phone,
        expiresAt: res.client.expiresAt,
      });
      setCopiedInvite(false);
    }
  };

  const handleToggleDemoActive = async (demo: AdminDemoItem) => {
    const res = await api.updateDemo(adminToken, demo.id, {active: !demo.active});
    setDemos((prev) => prev.map((d) => (d.id === demo.id ? res.demo : d)));
    onCatalogChanged();
  };

  const handleDeleteDemo = async (demoId: string) => {
    await api.deleteDemo(adminToken, demoId);
    setDemos((prev) => prev.filter((d) => d.id !== demoId));
    onCatalogChanged();
  };

  const handleUpdateFeedback = async (item: FeedbackItem, nextStatus: FeedbackStatus) => {
    setSavingFeedbackId(item.id);
    try {
      const res = await api.updateFeedback(adminToken, item.id, {
        status: nextStatus,
        adminReply: replyDrafts[item.id] ?? item.adminReply,
      });
      setFeedback((prev) => prev.map((f) => (f.id === item.id ? res.item : f)));
    } finally {
      setSavingFeedbackId(null);
    }
  };

  const visibleFeedback = feedback.filter((f) => fbFilter === 'all' || f.status === fbFilter);

  const navItems = [
    {id: 'requests', icon: UserCheck, label: `Phone Requests (${pendingRequestsCount})`},
    {id: 'clients', icon: Users, label: 'Clients & 3-Seat Keys'},
    {id: 'demos', icon: FolderPlus, label: 'Demo Repository'},
    {id: 'feedback', icon: MessageSquare, label: `Feedback (${feedback.length})`},
    {id: 'overview', icon: LayoutDashboard, label: 'Overview & Audit'},
  ] as const;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="w-full lg:w-64 shrink-0 bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="px-2 pt-1 pb-3 border-b border-slate-100">
            <div className="text-[11px] font-medium text-blue-700">Future Fusions Infotech</div>
            <div className="font-display font-bold text-base text-slate-900 mt-0.5">
              Super Admin Console
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map(({id, icon: Icon, label}) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                  tab === id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="hidden lg:block border-t border-slate-100 pt-3 space-y-2">
            <button
              type="button"
              onClick={() => loadOverview(adminToken)}
              disabled={loadingData}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              Sync Workspace
            </button>
            <button
              type="button"
              onClick={onAdminLogout}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-rose-200 text-xs font-medium text-rose-700 hover:bg-rose-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              Lock Admin Session
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">
                Future Fusions Infotech / Admin /{' '}
                <span className="text-slate-900 font-medium capitalize">{tab}</span>
              </div>
              <h1 className="font-display font-bold text-lg text-slate-900 mt-0.5">
                {tab === 'requests' && 'Reviewer Phone Requests & OTP Approval (Max 3 Users)'}
                {tab === 'clients' && 'Client Credentials, 3-Seat Limits & 5-Day Expiry'}
                {tab === 'demos' && 'Protected Project Demo Repository'}
                {tab === 'feedback' && 'Client Corrections & New Requirements'}
                {tab === 'overview' && 'Platform Overview & Security Audit Log'}
              </h1>
            </div>
            <div className="flex lg:hidden items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => loadOverview(adminToken)}
                disabled={loadingData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                Sync
              </button>
              <button
                type="button"
                onClick={onAdminLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                Lock
              </button>
            </div>
          </div>

          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 bg-white border border-slate-200 rounded-2xl divide-y md:divide-y-0 md:divide-x divide-slate-200 overflow-hidden">
            <div className="p-4 sm:p-5">
              <div className="text-xs text-slate-500">Pending Phone Requests</div>
              <div className="font-display text-2xl font-bold tabular-nums text-blue-700 mt-1">
                {pendingRequestsCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Needs Admin OTP approval</div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-slate-500">Active Clients (5d)</div>
              <div className="font-display text-2xl font-bold tabular-nums text-emerald-700 mt-1">
                {activeClientsCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Max 3 users per demo</div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-slate-500">Hosted Demos</div>
              <div className="font-display text-2xl font-bold tabular-nums text-slate-900 mt-1">
                {demos.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Raw URLs hidden</div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="text-xs text-slate-500">Open Feedback</div>
              <div className="font-display text-2xl font-bold tabular-nums text-amber-700 mt-1">
                {pendingFeedbackCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{feedback.length} total logged</div>
            </div>
          </div>

          {/* Global Admin Action / Issued OTP Banner */}
          {adminActionMessage && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-3">
              <span>{adminActionMessage}</span>
              <button
                type="button"
                onClick={() => setAdminActionMessage(null)}
                className="underline font-medium shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {issuedOtpBanner && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-blue-900">
                  Admin-Issued Phone OTP Ready for {issuedOtpBanner.name}
                </div>
                <div className="font-mono text-sm text-blue-950">
                  Phone: <strong>{issuedOtpBanner.phone}</strong> · OTP:{' '}
                  <strong className="text-lg tracking-wider">{issuedOtpBanner.otp}</strong>
                </div>
                <div className="text-xs text-blue-700">
                  Share this OTP with the approved reviewer (valid 30 mins). They can enter it under Client Sign In → Phone OTP.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIssuedOtpBanner(null)}
                className="px-3.5 py-2 rounded-xl border border-blue-300 text-xs font-medium text-blue-900 hover:bg-blue-100 shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {issuedCard && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-emerald-800">
                  Future Fusions Infotech · 5-Day Credentials Issued ({issuedCard.company})
                </div>
                <div className="text-sm text-emerald-950 font-mono">
                  User ID: <strong>{issuedCard.userId}</strong> · Password:{' '}
                  <strong>{issuedCard.password}</strong>
                </div>
                <div className="text-xs text-emerald-800 font-mono">
                  Primary Phone: {issuedCard.phone} · Expires: {new Date(issuedCard.expiresAt).toLocaleDateString()} (5 Days)
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={copyInviteText}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap"
                >
                  {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedInvite ? 'Copied Invite' : 'Copy Client Invite'}
                </button>
                <button
                  type="button"
                  onClick={() => setIssuedCard(null)}
                  className="px-3 py-2 rounded-xl border border-emerald-300 text-xs text-emerald-900 hover:bg-emerald-100"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* TAB: REVIEWER PHONE ACCESS REQUESTS */}
          {tab === 'requests' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-base text-slate-900">
                      Incoming Reviewer Access Requests
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Approve a requested phone number to generate an OTP (strictly capped at 3 users per client demo).
                    </p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {accessRequests.length} requests
                  </span>
                </div>

                {accessRequests.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No reviewer phone requests yet. When a teammate requests access under Client Sign In → Request Seat, it appears here.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {accessRequests.map((r) => {
                      const parentClient = clients.find((c) => c.id === r.clientId);
                      const seatsUsed = parentClient?.approvedSeats.length ?? 0;
                      const maxSeats = parentClient?.maxSeats ?? 3;
                      return (
                        <div
                          key={r.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="font-semibold text-slate-900 text-sm">{r.requesterName}</span>
                              <span>·</span>
                              <span className="font-mono text-slate-700">{r.phone}</span>
                              <span>·</span>
                              <span className="font-mono text-blue-700">{r.userId}</span>
                              <span>({r.companyName})</span>
                            </div>
                            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                              <span>
                                Seats used: <strong className="font-mono tabular-nums">{seatsUsed}/{maxSeats}</strong>
                              </span>
                              <span>Requested {new Date(r.createdAt).toLocaleString()}</span>
                              {r.status === 'approved' && r.issuedOtp && (
                                <span className="font-mono text-emerald-700 font-semibold">
                                  Issued OTP: {r.issuedOtp}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {r.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveRequest(r)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium whitespace-nowrap"
                                >
                                  <PhoneCall className="w-3.5 h-3.5" />
                                  Approve & Issue OTP
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectRequest(r.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium whitespace-nowrap"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              </>
                            ) : (
                              <span
                                className={`text-xs font-semibold capitalize ${
                                  r.status === 'approved' ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {r.status}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: CLIENTS, 3-SEAT CONTROL & 5-DAY EXPIRY */}
          {tab === 'clients' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateClient}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
              >
                <div>
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Issue New Primary Client Credentials (5-Day Window · Max 3 Users)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Creates Seat 1 (Primary Client). Up to 2 more reviewers can request access via Phone OTP.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Client / Company *</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Kaveri Builders"
                      className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Primary Contact Name</label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Primary Phone *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9840012345"
                      className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">User ID (optional)</label>
                    <input
                      type="text"
                      value={customUserId}
                      onChange={(e) => setCustomUserId(e.target.value)}
                      placeholder="Auto-generated"
                      className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Password (optional)</label>
                    <input
                      type="text"
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="Auto-generated"
                      className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Expiry (Default 5 Days)</label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={expiryDays}
                      onChange={(e) => setExpiryDays(Number(e.target.value) || 5)}
                      className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Assigned Demos Unlocked for This Client
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {demos.map((d) => {
                      const checked = assignedDemoIds.includes(d.id);
                      return (
                        <label
                          key={d.id}
                          className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-xs transition-colors ${
                            checked
                              ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleAssignDemo(d.id)}
                            className="accent-blue-700"
                          />
                          <span className="font-medium truncate">{d.title}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {clientFormError && <p className="text-xs text-rose-600">{clientFormError}</p>}

                <button
                  type="submit"
                  disabled={creatingClient}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  {creatingClient ? 'Generating Access...' : 'Generate 5-Day Client Access'}
                </button>
              </form>

              <div className="space-y-4">
                {clients.map((c) => {
                  const daysLeft = Math.ceil((c.expiresAt - now) / (24 * 60 * 60 * 1000));
                  const isExpired = daysLeft <= 0;
                  const isEditing = editingClientId === c.id;
                  return (
                    <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display font-bold text-base text-slate-900">{c.companyName}</h3>
                            <span className="font-mono text-xs text-blue-700 font-semibold">{c.userId}</span>
                            <span
                              className={`text-xs font-medium ${
                                !c.active || isExpired ? 'text-rose-700' : 'text-emerald-700'
                              }`}
                            >
                              {!c.active ? 'Paused' : isExpired ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft}d left`}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500">
                            Primary: {c.contactName} ({c.phone}) · Expires {new Date(c.expiresAt).toLocaleDateString()} ·{' '}
                            <span className="font-mono tabular-nums">{c.viewCount} views</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRegenerateId(c)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-medium whitespace-nowrap"
                          >
                            New ID (5d)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleClientAction(c, {extendDays: 5})}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-medium whitespace-nowrap"
                          >
                            +5 Days
                          </button>
                          <button
                            type="button"
                            onClick={() => handleKillSessions(c.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-300 hover:bg-amber-50 text-amber-800 text-[11px] font-medium whitespace-nowrap"
                          >
                            Kill Sessions
                          </button>
                          <button
                            type="button"
                            onClick={() => handleClientAction(c, {active: !c.active})}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-medium whitespace-nowrap"
                          >
                            {c.active ? 'Pause' : 'Resume'}
                          </button>
                          {!isExpired && (
                            <button
                              type="button"
                              onClick={() => handleClientAction(c, {expireNow: true})}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-[11px] font-medium whitespace-nowrap"
                            >
                              Expire Now
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Assigned Demos */}
                      <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-3 w-full">
                            {demos.map((d) => (
                              <label key={d.id} className="flex items-center gap-1.5 text-slate-700">
                                <input
                                  type="checkbox"
                                  checked={editingDemos.includes(d.id)}
                                  onChange={() =>
                                    setEditingDemos((prev) =>
                                      prev.includes(d.id)
                                        ? prev.filter((id) => id !== d.id)
                                        : [...prev, d.id],
                                    )
                                  }
                                  className="accent-blue-700"
                                />
                                <span>{d.title}</span>
                              </label>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleSaveClientDemos(c.id)}
                              className="px-3 py-1 rounded-lg bg-blue-700 text-white font-medium"
                            >
                              Save Demos
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingClientId(null)}
                              className="px-3 py-1 rounded-lg border border-slate-300 text-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="text-slate-600">
                              <strong className="text-slate-800">Unlocked Demos:</strong>{' '}
                              {c.assignedDemoIds
                                .map((id) => demos.find((d) => d.id === id)?.title || id)
                                .join(', ') || 'None'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingClientId(c.id);
                                setEditingDemos(c.assignedDemoIds);
                              }}
                              className="text-blue-700 hover:underline font-medium"
                            >
                              Edit Demos
                            </button>
                          </>
                        )}
                      </div>

                      {/* 3-Seat Breakdown */}
                      <div className="border-t border-slate-100 pt-3 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            Approved Viewers ({c.approvedSeats.length} / {c.maxSeats} Max Seats)
                          </span>
                          <span className="text-slate-500">1 active device per seat</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          {c.approvedSeats.map((s, idx) => (
                            <div
                              key={s.id}
                              className="border border-slate-200 rounded-xl p-3 bg-slate-50/70 flex flex-col justify-between gap-2 text-xs"
                            >
                              <div>
                                <div className="font-medium text-slate-900 truncate">
                                  Seat {idx + 1}: {s.name}
                                </div>
                                <div className="font-mono text-slate-500 mt-0.5">
                                  {s.phone} · {s.role}
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                                <button
                                  type="button"
                                  onClick={() => handleIssueSeatOtp(c, s.id, s.name, s.phone)}
                                  className="text-blue-700 hover:underline font-medium"
                                >
                                  Issue OTP
                                </button>
                                {s.role === 'reviewer' && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSeat(c.id, s.id)}
                                    className="text-rose-700 hover:underline font-medium"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: DEMO REPOSITORY */}
          {tab === 'demos' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateDemo}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
              >
                <div>
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Push Project URL or Built-In Demo
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Any staging or GitHub deployment URL pushed here renders inside the Desktop, Tablet, Mobile Web, and Mobile App frames while keeping the raw URL hidden.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Project Title *</label>
                    <input
                      type="text"
                      required
                      value={demoTitle}
                      onChange={(e) => setDemoTitle(e.target.value)}
                      placeholder="e.g. Emerald Towers Residential Portal"
                      className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                    <select
                      value={demoCategory}
                      onChange={(e) => setDemoCategory(e.target.value as DemoCategory)}
                      className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-blue-600"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Preview Mode</label>
                    <select
                      value={demoPreviewMode}
                      onChange={(e) => setDemoPreviewMode(e.target.value as PreviewMode)}
                      className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-blue-600"
                    >
                      <option value="external">External URL (Renders in Multi-Device Frame)</option>
                      <option value="builtin">Built-In Interactive Template</option>
                    </select>
                  </div>
                  {demoPreviewMode === 'external' ? (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Deployed / Staging URL *
                      </label>
                      <input
                        type="url"
                        required
                        value={demoSourceUrl}
                        onChange={(e) => setDemoSourceUrl(e.target.value)}
                        placeholder="https://example.com"
                        className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Interactive Template</label>
                      <select
                        value={demoTemplateId}
                        onChange={(e) => setDemoTemplateId(e.target.value as BuiltinTemplateId)}
                        className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-blue-600"
                      >
                        <option value="builders">Builders & Real Estate (Floor Plans + EMI)</option>
                        <option value="healthcare">Healthcare Clinic Suite</option>
                        <option value="ecommerce">Luxury E-Commerce Storefront</option>
                        <option value="automotive">Electric Showroom Configurator</option>
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Tech Stack</label>
                    <input
                      type="text"
                      value={demoTechStack}
                      onChange={(e) => setDemoTechStack(e.target.value)}
                      className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Catalog Summary</label>
                    <input
                      type="text"
                      value={demoSummary}
                      onChange={(e) => setDemoSummary(e.target.value)}
                      placeholder="Short summary for client catalog..."
                      className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                {demoFormError && <p className="text-xs text-rose-600">{demoFormError}</p>}

                <button
                  type="submit"
                  disabled={creatingDemo}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors"
                >
                  <FolderPlus className="w-4 h-4" />
                  {creatingDemo ? 'Pushing...' : 'Push Demo to Vault'}
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {demos.map((d) => (
                  <div
                    key={d.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>{d.category}</span>
                        <span className="font-mono tabular-nums">{d.viewCount} views</span>
                      </div>
                      <h3 className="font-display font-bold text-base text-slate-900">{d.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{d.summary}</p>
                      <div className="text-[11px] font-mono text-slate-500 truncate pt-1">
                        Source: {d.sourceUrl}
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                      <span className={`text-xs font-medium ${d.active ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {d.active ? 'Published' : 'Hidden'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleDemoActive(d)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {d.active ? <PauseCircle className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
                          {d.active ? 'Hide' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDemo(d.id)}
                          aria-label={`Delete ${d.title}`}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: FEEDBACK & REQUIREMENTS */}
          {tab === 'feedback' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display font-bold text-base text-slate-900">
                  Client Corrections & New Requirement Tickets
                </h2>
                <div className="flex gap-1 bg-slate-200/70 p-1 rounded-xl">
                  {(['all', 'pending', 'in_progress', 'completed'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setFbFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap ${
                        fbFilter === status ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {status === 'in_progress' ? 'In Progress' : status}
                    </button>
                  ))}
                </div>
              </div>

              {visibleFeedback.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                  No feedback items match this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleFeedback.map((item) => (
                    <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500">
                            <span className="font-semibold text-slate-900">{item.clientName}</span> ({item.userId}) ·{' '}
                            <span>{item.demoTitle}</span> ·{' '}
                            <span>{item.type === 'correction' ? 'Correction' : 'New Requirement'}</span> ·{' '}
                            <span>{item.section}</span>
                          </div>
                          <p className="text-sm text-slate-900 leading-relaxed">{item.message}</p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <div className="text-xs font-mono text-slate-500 tabular-nums flex items-center gap-1 justify-end">
                            <Clock className="w-3 h-3" />
                            {new Date(item.createdAt).toLocaleDateString()}
                          </div>
                          <div className="text-xs font-medium capitalize text-amber-700">
                            Priority: {item.priority}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-200 pt-3 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                        <input
                          type="text"
                          value={replyDrafts[item.id] ?? ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({...prev, [item.id]: e.target.value}))
                          }
                          placeholder="Write reply from Future Fusions Infotech..."
                          className="flex-1 text-xs border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={item.status}
                            onChange={(e) => handleUpdateFeedback(item, e.target.value as FeedbackStatus)}
                            className="text-xs border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                          >
                            <option value="pending">Pending Review</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                          <button
                            type="button"
                            disabled={savingFeedbackId === item.id}
                            onClick={() => handleUpdateFeedback(item, item.status)}
                            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap"
                          >
                            {savingFeedbackId === item.id ? 'Saving...' : 'Save Reply'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: OVERVIEW & SECURITY AUDIT LOG */}
          {tab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-700" /> Live Access Audit Trail
                  </h2>
                  <span className="text-xs text-slate-400">Latest 20 events</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs max-h-96 overflow-y-auto">
                  {auditLogs.slice(0, 20).map((log) => (
                    <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-900">{log.event}</div>
                        <div className="text-slate-500 mt-0.5">
                          {log.companyName} ({log.userId}) · {log.actorLabel}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-emerald-700" /> Active Anti-Competitor Safeguards
                </h2>
                <div className="divide-y divide-slate-100 text-xs text-slate-600">
                  <div className="py-2.5">
                    <strong className="text-slate-900">3-Seat Maximum Enforcement:</strong> 1 Primary ID + maximum 2 Super Admin-approved Phone OTP reviewers per client.
                  </div>
                  <div className="py-2.5">
                    <strong className="text-slate-900">5-Day Auto Expiry & ID Rotation:</strong> Expired accounts lock automatically until Admin generates a fresh User ID.
                  </div>
                  <div className="py-2.5">
                    <strong className="text-slate-900">Single-Device Session Lock:</strong> Logging in on a second device invalidates the prior session immediately.
                  </div>
                  <div className="py-2.5">
                    <strong className="text-slate-900">Window-Blur Privacy Shield & Watermark:</strong> Preview blurs on tab-switch/focus loss and stamps traceable client identity across frames.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

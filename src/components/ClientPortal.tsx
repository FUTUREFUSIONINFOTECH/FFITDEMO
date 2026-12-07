import {useEffect, useState, type FormEvent} from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  LogOut,
  MessageSquarePlus,
  MonitorSmartphone,
  Send,
  ShieldCheck,
  Unlock,
  Users,
} from 'lucide-react';
import {api} from '../api';
import type {
  ClientAccount,
  DemoCatalogItem,
  FeedbackItem,
  FeedbackPriority,
  FeedbackType,
} from '../types';

interface Props {
  client: ClientAccount | null;
  clientToken: string | null;
  demos?: DemoCatalogItem[] | null;
  loading: boolean;
  launchingId: string | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onLaunchDemo: (demoId: string) => void;
  onOpenAdmin: () => void;
}

export function ClientPortal({
  client,
  clientToken,
  demos: demosProp,
  loading,
  launchingId,
  onOpenAuth,
  onLogout,
  onLaunchDemo,
  onOpenAdmin,
}: Props) {
  // Always use an array, even if the parent sends undefined.
  const demos = Array.isArray(demosProp) ? demosProp : [];
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [clientTab, setClientTab] = useState<'catalog' | 'requirements'>('catalog');

  const [myFeedback, setMyFeedback] = useState<FeedbackItem[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [selectedDemoId, setSelectedDemoId] = useState('');
  const [fbType, setFbType] = useState<FeedbackType>('correction');
  const [fbPriority, setFbPriority] = useState<FeedbackPriority>('normal');
  const [fbSection, setFbSection] = useState('Header & Layout');
  const [fbMessage, setFbMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbSuccess, setFbSuccess] = useState<string | null>(null);

  const unlockedDemos = demos.filter((d) => d.unlocked);
  const unlockedCount = unlockedDemos.length;
  const lockedCount = demos.length - unlockedCount;
  const approvedSeatCount = Array.isArray(client?.approvedSeats)
    ? client.approvedSeats.length
    : 0;
  const daysRemaining = client
    ? Math.max(0, Math.ceil((client.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)))
    : 0;

  useEffect(() => {
    if (!clientToken) {
      setMyFeedback([]);
      setClientTab('catalog');
      return;
    }
    setLoadingFeedback(true);
    api
      .getClientFeedback(clientToken)
      .then((res) => {
        setMyFeedback(Array.isArray(res?.feedback) ? res.feedback : []);
      })
      .catch(() => {
        setMyFeedback([]);
      })
      .finally(() => setLoadingFeedback(false));
  }, [clientToken]);

  useEffect(() => {
    if (unlockedDemos.length > 0 && !unlockedDemos.some((d) => d.id === selectedDemoId)) {
      setSelectedDemoId(unlockedDemos[0].id);
    }
  }, [unlockedDemos, selectedDemoId]);

  const categories = ['All', ...Array.from(new Set(demos.map((d) => d.category)))];
  const filtered = demos.filter((d) => categoryFilter === 'All' || d.category === categoryFilter);

  const handleSubmitPortalFeedback = async (e: FormEvent) => {
    e.preventDefault();
    if (!clientToken || !selectedDemoId) return;
    setFbError(null);
    setFbSuccess(null);
    if (fbMessage.trim().length < 4) {
      setFbError('Please describe the correction or new requirement (at least 4 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const {item} = await api.submitClientFeedback(clientToken, {
        demoId: selectedDemoId,
        type: fbType,
        section: fbSection,
        priority: fbPriority,
        message: fbMessage.trim(),
      });
      setMyFeedback((prev) => [item, ...prev]);
      setFbMessage('');
      setFbSuccess('Sent to Future Fusions Infotech engineering team.');
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Failed to submit.');
    } finally {
      setSubmitting(false);
    }
  };

  const statusText = (s: FeedbackItem['status']) => {
    if (s === 'completed') return 'Completed';
    if (s === 'in_progress') return 'In Progress';
    return 'Pending Review';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Guest Hero vs Authenticated Client Header */}
      {!client ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-slate-950 text-white rounded-2xl p-7 sm:p-9 flex flex-col justify-between space-y-6 border border-slate-800">
            <div className="space-y-4">
              <p className="text-xs font-medium text-sky-400 tracking-wide">
                Future Fusions Infotech · 5-Day Demo Vault · Max 3 Viewers
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance leading-tight">
                Controlled Project Previews Built for Confirmed Clients
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                Each demo is strictly limited to 3 approved users (1 Primary Client + 2 Super Admin-approved Phone OTP reviewers) and expires automatically after 5 days. Unassigned projects remain locked.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Unlock className="w-4 h-4" />
                Client Sign In / Request Seat
              </button>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
              >
                Super Admin Console
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <h2 className="font-display font-bold text-base text-slate-900">
                Anti-Leak Access Controls
              </h2>
              <div className="divide-y divide-slate-100 text-sm">
                <div className="py-2.5 flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">01</span>
                  <div>
                    <div className="font-medium text-slate-900">Maximum 3 Viewers Per Demo</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Primary client uses ID & Password; up to 2 teammates request access & verify via Admin-issued OTP.
                    </div>
                  </div>
                </div>
                <div className="py-2.5 flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">02</span>
                  <div>
                    <div className="font-medium text-slate-900">5-Day Automatic Expiry</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      After 5 days, access closes automatically until Future Fusions Infotech generates a new ID.
                    </div>
                  </div>
                </div>
                <div className="py-2.5 flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">03</span>
                  <div>
                    <div className="font-medium text-slate-900">Single-Device Session & Blur Shield</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      1 active session per seat, tab-blur privacy curtain, and traceable client watermarks.
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="border-t border-slate-200 pt-3.5 text-xs text-slate-500">
              Sample login: <span className="font-mono font-semibold text-slate-800">BLD-101</span> /{' '}
              <span className="font-mono font-semibold text-slate-800">demo101</span> or test expiry with{' '}
              <span className="font-mono font-semibold text-slate-800">EXP-099</span>.
            </div>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="bg-slate-950 text-white border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" /> Future Fusions Infotech Verified Client
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-200">{client.userId}</span>
                <span aria-hidden="true">·</span>
                <span>{client.contactName}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {client.companyName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300">
                <span className="font-mono font-semibold tabular-nums text-white">{unlockedCount}</span> unlocked ·{' '}
                <span className="font-mono font-semibold tabular-nums text-white">{lockedCount}</span> locked ·{' '}
                <span className="font-mono font-semibold tabular-nums text-sky-300">
                  {approvedSeatCount}/{client.maxSeats} approved viewers
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="border border-slate-800 rounded-xl px-4 py-2.5 bg-slate-900">
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Users className="w-3 h-3" /> Approved Seats
                </div>
                <div className="font-mono text-sm font-bold tabular-nums text-sky-400 mt-0.5">
                  {approvedSeatCount} / {client.maxSeats} Max
                </div>
              </div>
              <div className="border border-slate-800 rounded-xl px-4 py-2.5 bg-slate-900">
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {client.expiryDays}-Day Window
                </div>
                <div className="font-mono text-sm font-bold tabular-nums text-amber-400 mt-0.5">
                  {daysRemaining}d left · Exp {new Date(client.expiresAt).toLocaleDateString()}
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Workspace Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-1 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setClientTab('catalog')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  clientTab === 'catalog' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Demo Showcase ({demos.length})
              </button>
              <button
                type="button"
                onClick={() => setClientTab('requirements')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  clientTab === 'requirements'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                Corrections & Requirements ({myFeedback.length})
              </button>
            </div>

            {clientTab === 'catalog' && (
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <MonitorSmartphone className="w-3.5 h-3.5 text-slate-400" />
                Full Desktop, Tablet, Mobile Web & Mobile App Frames
              </span>
            )}
          </div>
        </section>
      )}

      {/* CATALOG VIEW */}
      {(!client || clientTab === 'catalog') && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Future Fusions Infotech Demo Portfolio
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                {client
                  ? 'Open your unlocked demo below to inspect across Desktop, Tablet, and Mobile frames.'
                  : 'All company demos are shown below; sign in to unlock only the project assigned to you.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-1 bg-slate-200/70 p-1 rounded-xl">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {lockedNotice && (
            <div className="border border-amber-200 bg-amber-50 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                <span>{lockedNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setLockedNotice(null)}
                className="text-amber-800 font-medium underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-80 rounded-2xl border border-slate-200 bg-white animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filtered.map((demo) => {
                const isUnlocked = Boolean(client && demo.unlocked);
                return (
                  <article
                    key={demo.id}
                    className={`bg-white border rounded-2xl overflow-hidden flex flex-col justify-between transition-all ${
                      isUnlocked ? 'border-blue-300 shadow-xs' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="relative h-52 bg-slate-100 overflow-hidden">
                        <img
                          src={demo.thumbnailUrl}
                          alt={demo.title}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover transition-transform duration-300 ${
                            isUnlocked ? 'hover:scale-[1.02]' : 'grayscale-[55%] opacity-75'
                          }`}
                        />
                        {!isUnlocked && (
                          <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center text-white p-4 text-center">
                            <div className="w-10 h-10 rounded-full bg-slate-900/90 border border-slate-700 flex items-center justify-center mb-2">
                              <Lock className="w-4 h-4 text-slate-200" />
                            </div>
                            <div className="text-xs font-medium">
                              {client ? 'Locked for Your Account' : 'Client Sign-In Required'}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-6 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span>{demo.category}</span>
                          {isUnlocked ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                              <Unlock className="w-3.5 h-3.5" /> Unlocked Access
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                              <Lock className="w-3.5 h-3.5" /> Locked
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-lg font-bold text-slate-900">{demo.title}</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">{demo.summary}</p>
                        <div className="text-xs text-slate-500 pt-1">
                          {(Array.isArray(demo.techStack) ? demo.techStack : []).join(' · ')}
                        </div>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-2">
                      {isUnlocked ? (
                        <button
                          type="button"
                          disabled={launchingId === demo.id}
                          onClick={() => onLaunchDemo(demo.id)}
                          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors"
                        >
                          <span>
                            {launchingId === demo.id
                              ? 'Opening Protected Frame...'
                              : 'Launch Multi-Device Demo'}
                          </span>
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!client) {
                              onOpenAuth();
                            } else {
                              setLockedNotice(
                                `"${demo.title}" is restricted. Only demos assigned to ${client.companyName} (${client.userId}) by Future Fusions Infotech Admin can be opened.`,
                              );
                            }
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-medium transition-colors"
                        >
                          <Lock className="w-4 h-4" />
                          <span>{client ? 'Restricted — Request Admin Access' : 'Sign In to Check Access'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SEPARATE CLIENT CORRECTIONS & REQUIREMENTS TAB */}
      {client && clientTab === 'requirements' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmitPortalFeedback}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Submit Correction or New Requirement
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Separate from the demo viewport so your preview frames stay full size.
              </p>
            </div>

            {unlockedDemos.length === 0 ? (
              <p className="text-xs text-slate-600">No unlocked demos assigned to submit feedback on.</p>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Project Demo</label>
                  <select
                    value={selectedDemoId}
                    onChange={(e) => setSelectedDemoId(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-blue-600"
                  >
                    {unlockedDemos.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFbType('correction')}
                    className={`py-2 px-3 rounded-md text-xs font-medium ${
                      fbType === 'correction' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Design Correction
                  </button>
                  <button
                    type="button"
                    onClick={() => setFbType('requirement')}
                    className={`py-2 px-3 rounded-md text-xs font-medium ${
                      fbType === 'requirement' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    New Requirement
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Section</label>
                    <input
                      type="text"
                      value={fbSection}
                      onChange={(e) => setFbSection(e.target.value)}
                      className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                    <select
                      value={fbPriority}
                      onChange={(e) => setFbPriority(e.target.value as FeedbackPriority)}
                      className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-blue-600"
                    >
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Details</label>
                  <textarea
                    rows={4}
                    value={fbMessage}
                    onChange={(e) => setFbMessage(e.target.value)}
                    placeholder="Describe UI changes, text edits, or new requirements..."
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-600 resize-none"
                  />
                </div>

                {fbError && <p className="text-xs text-rose-600">{fbError}</p>}
                {fbSuccess && <p className="text-xs text-emerald-700">{fbSuccess}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Submit to Future Fusions Infotech'}
                </button>
              </>
            )}
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">
                Your Submitted Corrections & Requirements
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">{myFeedback.length} items</span>
            </div>

            {loadingFeedback ? (
              <div className="text-sm text-slate-500 py-8 text-center">Loading tickets...</div>
            ) : myFeedback.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                No feedback or new requirements submitted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {myFeedback.map((item) => (
                  <div key={item.id} className="border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        <strong className="text-slate-800">{item.demoTitle}</strong> ·{' '}
                        {item.type === 'correction' ? 'Correction' : 'New Requirement'} · {item.section}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          item.status === 'completed'
                            ? 'text-emerald-700'
                            : item.status === 'in_progress'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {item.status === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {statusText(item.status)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">{item.message}</p>
                    {item.adminReply && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700">
                        <span className="font-semibold text-blue-700">Future Fusions Infotech Reply: </span>
                        {item.adminReply}
                      </div>
                    )}
                    <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                      Priority: {item.priority} · {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

import {useEffect, useState, type FormEvent} from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  CheckCircle2,
  Clock,
  EyeOff,
  Lock,
  MessageSquarePlus,
  Monitor,
  Send,
  ShieldAlert,
  ShieldCheck,
  Signal,
  Smartphone,
  SmartphoneCharging,
  Tablet,
  Wifi,
  X,
} from 'lucide-react';
import {api, ApiError} from '../api';
import type {
  ClientAccount,
  DeviceViewport,
  FeedbackItem,
  FeedbackPriority,
  FeedbackType,
  LaunchDemoResponse,
} from '../types';
import {InteractiveDemoTemplates} from './InteractiveDemoTemplates';

interface Props {
  token: string;
  client: ClientAccount;
  launchData: LaunchDemoResponse;
  onClose: () => void;
  onSessionExpired: (message: string) => void;
}

export function ProtectedDemoViewer({
  token,
  client,
  launchData,
  onClose,
  onSessionExpired,
}: Props) {
  const {demo, externalUrl, watermarkText} = launchData;
  const [viewport, setViewport] = useState<DeviceViewport>('desktop');
  const [showFeedbackDrawer, setShowFeedbackDrawer] = useState(false);
  const [protectionNotice, setProtectionNotice] = useState<string | null>(null);
  const [privacyShieldActive, setPrivacyShieldActive] = useState(false);

  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(true);
  const [fbType, setFbType] = useState<FeedbackType>('correction');
  const [fbPriority, setFbPriority] = useState<FeedbackPriority>('normal');
  const [fbSection, setFbSection] = useState('Header & Layout');
  const [fbMessage, setFbMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbSuccess, setFbSuccess] = useState<string | null>(null);

  const daysRemaining = Math.max(0, Math.ceil((client.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)));

  const triggerProtectionNotice = (msg: string) => {
    setProtectionNotice(msg);
    window.setTimeout(() => {
      setProtectionNotice((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  useEffect(() => {
    let cancelled = false;
    setLoadingFeedback(true);
    api
      .getClientFeedback(token, demo.id)
      .then((res) => {
        if (!cancelled) setFeedbackList(res.feedback);
      })
      .catch((err) => {
        if (
          err instanceof ApiError &&
          (err.code === 'ACCESS_EXPIRED' || err.code === 'ACCESS_REVOKED' || err.code === 'SESSION_REPLACED')
        ) {
          onSessionExpired(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingFeedback(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, demo.id, onSessionExpired]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (
        (mod && (key === 's' || key === 'p' || key === 'u')) ||
        e.key === 'F12' ||
        e.key === 'PrintScreen' ||
        (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c'))
      ) {
        e.preventDefault();
        triggerProtectionNotice('Saving, printing, screenshots, and source inspection are restricted.');
      }
    };
    const handleVisibility = () => {
      if (document.hidden) {
        setPrivacyShieldActive(true);
      }
    };
    const handleWindowBlur = () => {
      setPrivacyShieldActive(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, []);

  const handleSubmitFeedback = async (e: FormEvent) => {
    e.preventDefault();
    setFbError(null);
    setFbSuccess(null);
    if (fbMessage.trim().length < 4) {
      setFbError('Please enter at least 4 characters describing your correction or requirement.');
      return;
    }
    setSubmitting(true);
    try {
      const {item} = await api.submitClientFeedback(token, {
        demoId: demo.id,
        type: fbType,
        section: fbSection,
        priority: fbPriority,
        message: fbMessage.trim(),
      });
      setFeedbackList((prev) => [item, ...prev]);
      setFbMessage('');
      setFbSuccess('Submitted to Future Fusions Infotech team.');
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === 'ACCESS_EXPIRED' || err.code === 'ACCESS_REVOKED' || err.code === 'SESSION_REPLACED')
      ) {
        onSessionExpired(err.message);
        return;
      }
      setFbError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const statusLabel = (s: FeedbackItem['status']) => {
    if (s === 'completed') return 'Updated';
    if (s === 'in_progress') return 'In Progress';
    return 'Pending Review';
  };

  const renderPreviewBody = () => (
    <div className="relative min-h-full bg-white">
      {demo.previewMode === 'builtin' ? (
        <InteractiveDemoTemplates
          templateId={demo.builtinTemplateId || 'builders'}
          demoTitle={demo.title}
          thumbnailUrl={demo.thumbnailUrl}
          viewport={viewport}
        />
      ) : externalUrl ? (
        <div className="relative w-full h-full min-h-[640px] bg-white flex flex-col">
          <iframe
            src={externalUrl}
            title={demo.title}
            sandbox="allow-scripts allow-forms allow-same-origin"
            referrerPolicy="no-referrer"
            className="w-full flex-1 min-h-[620px] border-0"
          />
          <div className="bg-slate-900 text-slate-300 text-[11px] px-4 py-2 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <span className="truncate">Future Fusions Infotech Sandboxed Frame (Raw URL Protected)</span>
            <span className="text-slate-400 shrink-0">{viewport.replace('_', ' ')}</span>
          </div>
        </div>
      ) : (
        <div className="p-10 text-center text-slate-600 text-sm">
          Preview source unavailable. Contact Future Fusions Infotech Admin.
        </div>
      )}

      {/* Subtle Traceable Client Watermark Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none z-20 flex flex-wrap items-center justify-around gap-10 opacity-[0.07] -rotate-12 scale-110"
      >
        {Array.from({length: 8}).map((_, idx) => (
          <div key={idx} className="font-mono text-[11px] font-semibold text-slate-900 whitespace-nowrap">
            {watermarkText}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="no-print-vault fixed inset-0 z-40 bg-slate-950 text-slate-100 flex flex-col">
      {/* Compact Single-Row Top Toolbar */}
      <header className="border-b border-slate-800 bg-slate-900/95 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Catalog
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-semibold text-sm text-white truncate">{demo.title}</h1>
            <p className="text-[11px] text-slate-400 truncate">
              Future Fusions Infotech · {client.companyName} ·{' '}
              <span className="font-mono tabular-nums text-amber-400">
                {daysRemaining}d left (5d policy)
              </span>
            </p>
          </div>
        </div>

        {/* 4-Device Frame Switcher */}
        <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-1 rounded-xl overflow-x-auto max-w-full shrink-0">
          {(
            [
              ['desktop', Monitor, 'Desktop'],
              ['tablet', Tablet, 'Tablet'],
              ['mobile', Smartphone, 'Mobile Web'],
              ['mobile_app', SmartphoneCharging, 'Mobile App'],
            ] as const
          ).map(([mode, Icon, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewport(mode)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewport === mode
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden xl:flex items-center gap-1.5 text-[11px] text-emerald-400 px-2.5 py-1.5 border border-emerald-500/30 rounded-lg bg-emerald-950/30 whitespace-nowrap shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            1 Device / Seat · Share Blocked
          </div>

          <button
            type="button"
            onClick={() => setShowFeedbackDrawer(true)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Corrections & Requirements ({feedbackList.length})
          </button>
        </div>
      </header>

      {/* Protection Toast */}
      {protectionNotice && (
        <div className="bg-amber-950 border-b border-amber-700/60 px-4 py-2 text-xs text-amber-200 flex items-center justify-center gap-2 shrink-0">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{protectionNotice}</span>
        </div>
      )}

      {/* Full-Scale Preview Stage */}
      <div
        className={`flex-1 min-h-0 overflow-auto relative protected-surface ${
          viewport === 'desktop'
            ? 'bg-slate-900 p-2 sm:p-4'
            : 'bg-[radial-gradient(circle_at_top,#1e293b_0%,#020617_70%)] p-4 sm:p-6 flex justify-center items-start'
        }`}
        onContextMenu={(e) => {
          e.preventDefault();
          triggerProtectionNotice('Right-click, inspect, and save-as are disabled inside protected client demos.');
        }}
        onCopy={(e) => {
          e.preventDefault();
          triggerProtectionNotice('Direct text copying is restricted in protected client previews.');
        }}
      >
        {/* DESKTOP FRAME — Full-width True Desktop Monitor Browser */}
        {viewport === 'desktop' && (
          <div className="w-full max-w-[1440px] mx-auto bg-white rounded-xl overflow-hidden border border-slate-700 shadow-2xl flex flex-col min-h-[calc(100vh-108px)]">
            <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-3 h-3 rounded-full bg-rose-400/80" />
                  <span className="w-3 h-3 rounded-full bg-amber-400/80" />
                  <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
                </div>
                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1 text-xs text-slate-600 font-mono max-w-md w-full truncate">
                  <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="truncate">https://preview.futurefusions.in/{demo.id}</span>
                </div>
              </div>
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap shrink-0">
                Desktop Workspace (1440px)
              </span>
            </div>
            <div className="flex-1 overflow-y-auto">{renderPreviewBody()}</div>
          </div>
        )}

        {/* TABLET FRAME — Wide 880px Tablet Canvas */}
        {viewport === 'tablet' && (
          <div className="w-full max-w-[880px] mx-auto bg-slate-900 rounded-[26px] p-3 border border-slate-700 shadow-2xl flex flex-col min-h-[680px] h-[calc(100vh-112px)]">
            <div className="flex items-center justify-between px-3 pb-2 text-xs text-slate-400 shrink-0">
              <span className="font-mono">Tablet Preview · 880px</span>
              <span className="w-2 h-2 rounded-full bg-slate-700" />
              <span className="font-mono text-emerald-400">Protected</span>
            </div>
            <div className="flex-1 bg-white rounded-[16px] overflow-hidden flex flex-col border border-slate-800">
              <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center gap-2 text-xs text-slate-600 font-mono shrink-0">
                <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="truncate">preview.futurefusions.in/{demo.id}</span>
              </div>
              <div className="flex-1 overflow-y-auto">{renderPreviewBody()}</div>
            </div>
          </div>
        )}

        {/* MOBILE WEB FRAME — Spacious 440px Pro-Max Width */}
        {viewport === 'mobile' && (
          <div className="w-full max-w-[440px] mx-auto bg-slate-900 rounded-[32px] p-2.5 border border-slate-700 shadow-2xl flex flex-col min-h-[660px] h-[min(840px,calc(100vh-105px))]">
            <div className="flex items-center justify-between px-4 py-1.5 text-[11px] text-slate-400 shrink-0">
              <span className="font-mono">Mobile Browser · 440px</span>
              <span className="w-14 h-1.5 rounded-full bg-slate-700" />
              <span className="font-mono text-emerald-400">Protected</span>
            </div>
            <div className="flex-1 bg-white rounded-[24px] overflow-hidden flex flex-col border border-slate-800">
              <div className="bg-slate-100 border-b border-slate-200 px-3.5 py-2 flex items-center gap-2 text-xs text-slate-600 font-mono shrink-0">
                <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="truncate">m.futurefusions.in/{demo.id}</span>
              </div>
              <div className="flex-1 overflow-y-auto">{renderPreviewBody()}</div>
            </div>
          </div>
        )}

        {/* MOBILE APP FRAME — Spacious 440px Native Phone Chassis */}
        {viewport === 'mobile_app' && (
          <div className="w-full max-w-[440px] mx-auto bg-slate-950 rounded-[40px] p-2.5 border-2 border-slate-700 shadow-2xl flex flex-col min-h-[680px] h-[min(850px,calc(100vh-105px))]">
            <div className="flex-1 bg-white rounded-[32px] overflow-hidden flex flex-col border border-slate-800">
              <div className="bg-slate-950 text-white px-5 pt-2.5 pb-2 flex items-center justify-between text-xs font-mono shrink-0">
                <span>9:41</span>
                <div className="w-24 h-4 bg-black rounded-full border border-slate-800" />
                <div className="flex items-center gap-1.5">
                  <Signal className="w-3.5 h-3.5" />
                  <Wifi className="w-3.5 h-3.5" />
                  <BatteryCharging className="w-4 h-4" />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto">{renderPreviewBody()}</div>
              <div className="bg-white py-2 flex justify-center border-t border-slate-100 shrink-0">
                <span className="w-32 h-1 rounded-full bg-slate-300" />
              </div>
            </div>
          </div>
        )}

        {/* Anti-Competitor Tab-Switch / Blur Privacy Curtain */}
        {privacyShieldActive && (
          <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
              <div className="w-12 h-12 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center mx-auto">
                <EyeOff className="w-5 h-5 text-blue-400" />
              </div>
              <h2 className="font-display font-bold text-lg text-white">
                Protected Preview Paused
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Preview automatically obscured when window focus was lost to prevent unauthorized background capture or sharing.
              </p>
              <button
                type="button"
                onClick={() => setPrivacyShieldActive(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
              >
                Resume Protected Preview
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SEPARATE Slide-Over Drawer for Corrections & New Requirements */}
      {showFeedbackDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
          <div
            className="flex-1"
            onClick={() => setShowFeedbackDrawer(false)}
            aria-hidden="true"
          />
          <aside className="w-full max-w-md bg-slate-900 border-l border-slate-800 text-slate-100 flex flex-col h-full shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-3 shrink-0">
              <div>
                <h2 className="font-display font-semibold text-base text-white">
                  Corrections & New Requirements
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Logged separately for <span className="text-slate-200">{demo.title}</span> — Future Fusions Infotech
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFeedbackDrawer(false)}
                aria-label="Close feedback drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitFeedback} className="p-5 border-b border-slate-800 space-y-3 shrink-0">
              <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setFbType('correction')}
                  className={`py-2 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    fbType === 'correction' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Design Correction
                </button>
                <button
                  type="button"
                  onClick={() => setFbType('requirement')}
                  className={`py-2 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    fbType === 'requirement' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  New Requirement
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Section / Screen</label>
                  <input
                    type="text"
                    value={fbSection}
                    onChange={(e) => setFbSection(e.target.value)}
                    placeholder="e.g. Cost Estimator"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Priority</label>
                  <select
                    value={fbPriority}
                    onChange={(e) => setFbPriority(e.target.value as FeedbackPriority)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  {fbType === 'correction' ? 'Correction details' : 'New requirement details'}
                </label>
                <textarea
                  rows={3}
                  value={fbMessage}
                  onChange={(e) => setFbMessage(e.target.value)}
                  placeholder="Describe the change or additional requirement clearly..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {fbError && <p className="text-xs text-rose-400">{fbError}</p>}
              {fbSuccess && <p className="text-xs text-emerald-400">{fbSuccess}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-medium transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Submitting...' : 'Send to Future Fusions Infotech'}
              </button>
            </form>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              <div className="text-xs font-medium text-slate-400">
                Submitted Tickets ({feedbackList.length})
              </div>
              {loadingFeedback ? (
                <div className="text-xs text-slate-500 py-4">Loading feedback history...</div>
              ) : feedbackList.length === 0 ? (
                <div className="text-xs text-slate-500 border border-slate-800 rounded-xl p-4">
                  No corrections or requirements logged for this demo yet.
                </div>
              ) : (
                feedbackList.map((item) => (
                  <div key={item.id} className="border border-slate-800 rounded-xl p-3.5 bg-slate-950/70 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>
                        {item.type === 'correction' ? 'Correction' : 'New Requirement'} · {item.section}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          item.status === 'completed'
                            ? 'text-emerald-400'
                            : item.status === 'in_progress'
                              ? 'text-amber-400'
                              : 'text-slate-300'
                        }`}
                      >
                        {item.status === 'completed' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {statusLabel(item.status)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">{item.message}</p>
                    {item.adminReply && (
                      <div className="border-t border-slate-800 pt-2 text-[11px] text-sky-300">
                        <span className="font-medium text-sky-200">Future Fusions Infotech: </span>
                        {item.adminReply}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      Priority: {item.priority} · {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

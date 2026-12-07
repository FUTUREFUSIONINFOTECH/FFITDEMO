import {useState, type FormEvent} from 'react';
import {AlertTriangle, CheckCircle2, KeyRound, Lock, Phone, ShieldCheck, UserPlus, X} from 'lucide-react';
import {api, ApiError} from '../api';
import type {ClientSession} from '../types';

interface Props {
  onSuccess: (session: ClientSession) => void;
  onClose?: () => void;
  initialExpiredMessage?: string | null;
}

export function ClientAuthModal({onSuccess, onClose, initialExpiredMessage}: Props) {
  const [authTab, setAuthTab] = useState<'credentials' | 'otp' | 'request'>('credentials');

  // Option 1: Primary Client User ID + Password
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');

  // Option 2: Approved Phone + OTP
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpHint, setOtpHint] = useState<string | null>(null);
  const [otpInfo, setOtpInfo] = useState<string | null>(null);

  // Option 3: Request Reviewer Access (Seat 2 or 3 of max 3)
  const [reqUserId, setReqUserId] = useState('BLD-101');
  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqSuccess, setReqSuccess] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialExpiredMessage || null);
  const [expiredState, setExpiredState] = useState<{message: string; company?: string} | null>(
    initialExpiredMessage ? {message: initialExpiredMessage} : null,
  );

  const handlePasswordLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setExpiredState(null);
    setLoading(true);
    try {
      const session = await api.clientLoginWithPassword(userId.trim(), password);
      onSuccess(session);
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === 'ACCESS_EXPIRED' || err.code === 'ACCESS_REVOKED' || err.code === 'SESSION_REPLACED')
      ) {
        setExpiredState({message: err.message, company: err.companyName});
      } else {
        setError(err instanceof Error ? err.message : 'Unable to verify credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtpForApprovedSeat = async () => {
    setError(null);
    setExpiredState(null);
    setOtpHint(null);
    setOtpInfo(null);
    if (!phone.trim()) {
      setError('Enter your approved phone number first.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.clientRequestOtp(phone);
      setOtpInfo(`OTP ready for ${res.seatName} (${res.maskedPhone}).`);
      setOtpHint(res.demoOtpPreview);
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'ACCESS_EXPIRED' || err.code === 'ACCESS_REVOKED')) {
        setExpiredState({message: err.message, company: err.companyName});
      } else {
        setError(err instanceof Error ? err.message : 'Unable to generate OTP.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setExpiredState(null);
    setLoading(true);
    try {
      const session = await api.clientVerifyOtp(phone, otpCode);
      onSuccess(session);
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'ACCESS_EXPIRED' || err.code === 'ACCESS_REVOKED')) {
        setExpiredState({message: err.message, company: err.companyName});
      } else {
        setError(err instanceof Error ? err.message : 'Incorrect OTP code.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReviewerAccess = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setExpiredState(null);
    setReqSuccess(null);
    setLoading(true);
    try {
      const res = await api.clientRequestReviewerAccess(reqUserId.trim(), reqName.trim(), reqPhone.trim());
      setReqSuccess(res.message);
      setPhone(reqPhone.trim());
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'ACCESS_EXPIRED' || err.code === 'ACCESS_REVOKED')) {
        setExpiredState({message: err.message, company: err.companyName});
      } else {
        setError(err instanceof Error ? err.message : 'Unable to submit request.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (sample: {userId: string; password: string; phone: string}) => {
    setError(null);
    setExpiredState(null);
    setUserId(sample.userId);
    setPassword(sample.password);
    setPhone(sample.phone);
    setReqUserId(sample.userId);
    setOtpHint(null);
    setOtpInfo(null);
    setOtpCode('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl my-auto">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">Client Demo Access</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Future Fusions Infotech · Max 3 users per demo · 5-day expiry
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-6 space-y-5">
          {expiredState && (
            <div className="border border-rose-200 bg-rose-50 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{expiredState.company ? `${expiredState.company} — ` : ''}Access Restricted</span>
              </div>
              <p className="text-xs text-rose-700 leading-relaxed">{expiredState.message}</p>
            </div>
          )}

          {/* 3-Tab Auth Mode Switcher */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setAuthTab('credentials');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                authTab === 'credentials' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span>Primary ID</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('otp');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                authTab === 'otp' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>Phone OTP</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('request');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                authTab === 'request' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Request Seat</span>
            </button>
          </div>

          {authTab === 'credentials' && (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Primary Client User ID</label>
                <input
                  type="text"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="e.g. BLD-101"
                  className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Issued Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                <Lock className="w-4 h-4" />
                {loading ? 'Verifying Access...' : 'Sign In (Primary Seat 1)'}
              </button>
            </form>
          )}

          {authTab === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 leading-relaxed">
                For approved reviewers (Seats 2 & 3) or primary phone. Enter your phone number and the OTP issued by Super Admin.
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700">Approved Phone Number</label>
                  <button
                    type="button"
                    onClick={handleRequestOtpForApprovedSeat}
                    disabled={loading}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    Fetch / Request OTP
                  </button>
                </div>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876500002"
                  className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              {(otpInfo || otpHint) && (
                <div className="border border-blue-200 bg-blue-50 rounded-xl p-3 space-y-1 text-xs text-blue-900">
                  {otpInfo && <div className="font-medium">{otpInfo}</div>}
                  {otpHint && (
                    <div>
                      Active OTP:{' '}
                      <button
                        type="button"
                        onClick={() => setOtpCode(otpHint)}
                        className="font-mono font-bold underline cursor-pointer"
                      >
                        {otpHint}
                      </button>{' '}
                      (click to fill)
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Admin-Issued 6-Digit OTP</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full font-mono tracking-widest text-base border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              {error && <p className="text-xs text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Verifying OTP...' : 'Verify Phone & OTP'}
              </button>
            </form>
          )}

          {authTab === 'request' && (
            <form onSubmit={handleRequestReviewerAccess} className="space-y-3.5">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 leading-relaxed">
                Need another team member to review? Submit your phone number for Super Admin approval.{' '}
                <strong className="text-slate-900">Maximum 3 total viewers</strong> allowed per demo.
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Client User ID *</label>
                <input
                  type="text"
                  required
                  value={reqUserId}
                  onChange={(e) => setReqUserId(e.target.value)}
                  placeholder="e.g. BLD-101"
                  className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3.5 py-2 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    placeholder="e.g. Arjun Rao"
                    className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={reqPhone}
                    onChange={(e) => setReqPhone(e.target.value)}
                    placeholder="e.g. 9840098401"
                    className="w-full font-mono text-sm border border-slate-300 rounded-xl px-3.5 py-2 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-rose-600">{error}</p>}
              {reqSuccess && (
                <div className="border border-emerald-200 bg-emerald-50 rounded-xl p-3 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{reqSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                {loading ? 'Sending Request...' : 'Send Access Request to Super Admin'}
              </button>
            </form>
          )}

          {/* Demo Quick-Fill */}
          <div className="border-t border-slate-200 pt-4 space-y-2">
            <div className="text-xs font-medium text-slate-600">Demo Test Accounts (Click to fill)</div>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                {
                  label: 'Builders Primary (4d left · 2/3 seats used)',
                  userId: 'BLD-101',
                  password: 'demo101',
                  phone: '9876500002',
                },
                {
                  label: 'Healthcare Primary (3d left · 1/3 seats used)',
                  userId: 'MED-204',
                  password: 'demo204',
                  phone: '9123456780',
                },
                {
                  label: 'Expired 5-Day Demo (Tests lockout & ID renewal)',
                  userId: 'EXP-099',
                  password: 'demo099',
                  phone: '9000011111',
                },
              ].map((s) => (
                <button
                  key={s.userId}
                  type="button"
                  onClick={() => fillDemoAccount(s)}
                  className="text-left px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors flex items-center justify-between gap-2"
                >
                  <span className="text-xs text-slate-700 truncate">{s.label}</span>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">{s.userId}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

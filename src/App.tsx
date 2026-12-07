import {useCallback, useEffect, useState} from 'react';
import {ArrowLeft} from 'lucide-react';
import {api, ApiError} from './api';
import {ClientAuthModal} from './components/ClientAuthModal';
import {ClientPortal} from './components/ClientPortal';
import {InteractiveDemoTemplates} from './components/InteractiveDemoTemplates';
import {SuperAdminConsole} from './components/SuperAdminConsole';
import type {ClientAccount, ClientSession, DemoCatalogItem, LaunchDemoResponse} from './types';

export default function App() {
  const [portalMode, setPortalMode] = useState<'client' | 'admin'>('client');
  const [showClientAuth, setShowClientAuth] = useState(false);
  const [expiredNotice, setExpiredNotice] = useState<string | null>(null);

  // Tokens strictly kept in React memory (never persisted in localStorage)
  const [clientToken, setClientToken] = useState<string | null>(null);
  const [clientAccount, setClientAccount] = useState<ClientAccount | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [demos, setDemos] = useState<DemoCatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [activeLaunch, setActiveLaunch] = useState<LaunchDemoResponse | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);

  const loadCatalog = useCallback(async (token: string | null) => {
    setLoadingCatalog(true);
    try {
      if (token) {
        const res = await api.getClientDemos(token);
        setDemos(res.demos);
        setClientAccount(res.client);
      } else {
        const res = await api.getPublicCatalog();
        setDemos(res.demos);
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === 'ACCESS_EXPIRED' || err.code === 'ACCESS_REVOKED' || err.code === 'SESSION_REPLACED')
      ) {
        setClientToken(null);
        setClientAccount(null);
        setActiveLaunch(null);
        setExpiredNotice(err.message);
        setShowClientAuth(true);
        const pub = await api.getPublicCatalog().catch(() => ({demos: []}));
        setDemos(pub.demos);
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog(clientToken);
  }, [clientToken, loadCatalog]);

  const handleClientLoginSuccess = (session: ClientSession) => {
    setClientToken(session.token);
    setClientAccount(session.client);
    setShowClientAuth(false);
    setExpiredNotice(null);
    setLaunchError(null);
    setPortalMode('client');
  };

  const handleClientLogout = () => {
    setClientToken(null);
    setClientAccount(null);
    setActiveLaunch(null);
    setLaunchError(null);
  };

  const handleLaunchDemo = async (demoId: string) => {
    if (!clientToken) {
      setShowClientAuth(true);
      return;
    }
    setLaunchError(null);
    setLaunchingId(demoId);
    try {
      const launch = await api.launchDemo(clientToken, demoId);
      setActiveLaunch(launch);
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === 'ACCESS_EXPIRED' || err.code === 'ACCESS_REVOKED' || err.code === 'SESSION_REPLACED')
      ) {
        handleClientLogout();
        setExpiredNotice(err.message);
        setShowClientAuth(true);
      } else {
        setLaunchError(err instanceof Error ? err.message : 'Unable to open demo.');
      }
    } finally {
      setLaunchingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="bg-white/95 backdrop-blur-xs border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setPortalMode('client');
              setActiveLaunch(null);
            }}
            className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Future Fusions Infotech
          </button>

          {/* Zone 2: Concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => {
                setPortalMode('client');
                setActiveLaunch(null);
              }}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                portalMode === 'client'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-700'
                  : ''
              }`}
            >
              Client Portal
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalMode('admin');
                setActiveLaunch(null);
              }}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                portalMode === 'admin'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-700'
                  : ''
              }`}
            >
              Super Admin
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            {portalMode === 'client' ? (
              clientAccount ? (
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode('admin');
                    setActiveLaunch(null);
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Super Admin
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowClientAuth(true)}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-xl hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Client Sign In
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => setPortalMode('client')}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-xl hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                Client Portal
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {launchError && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div className="border border-rose-200 bg-rose-50 rounded-xl px-4 py-3 text-xs text-rose-800">
              {launchError}
            </div>
          </div>
        )}

        {portalMode === 'client' ? (
          activeLaunch && clientAccount ? (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveLaunch(null)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Catalog
                  </button>
                  <div>
                    <h1 className="font-display font-bold text-lg text-slate-900">
                      {activeLaunch.demo.title}
                    </h1>
                    <p className="text-xs text-slate-500">
                      {activeLaunch.demo.category} · {clientAccount.companyName}
                    </p>
                  </div>
                </div>
              </div>

              {activeLaunch.demo.previewMode === 'builtin' ? (
                <InteractiveDemoTemplates
                  templateId={activeLaunch.demo.builtinTemplateId || 'builders'}
                  demoTitle={activeLaunch.demo.title}
                  thumbnailUrl={activeLaunch.demo.thumbnailUrl}
                />
              ) : activeLaunch.externalUrl ? (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <iframe
                    src={activeLaunch.externalUrl}
                    title={activeLaunch.demo.title}
                    sandbox="allow-scripts allow-forms allow-same-origin"
                    referrerPolicy="no-referrer"
                    className="w-full h-[760px] border-0"
                  />
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                  Demo source is unavailable.
                </div>
              )}
            </div>
          ) : (
            <ClientPortal
              client={clientAccount}
              clientToken={clientToken}
              demos={demos}
              loading={loadingCatalog}
              launchingId={launchingId}
              onOpenAuth={() => setShowClientAuth(true)}
              onLogout={handleClientLogout}
              onLaunchDemo={handleLaunchDemo}
              onOpenAdmin={() => setPortalMode('admin')}
            />
          )
        ) : (
          <SuperAdminConsole
            adminToken={adminToken}
            onAdminLogin={(token) => setAdminToken(token)}
            onAdminLogout={() => setAdminToken(null)}
            onCatalogChanged={() => loadCatalog(clientToken)}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Future Fusions Infotech · Private Client Demo Portal</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setPortalMode('client');
                setActiveLaunch(null);
              }}
              className="hover:text-slate-900"
            >
              Client Portal
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalMode('admin');
                setActiveLaunch(null);
              }}
              className="hover:text-slate-900"
            >
              Super Admin
            </button>
          </div>
        </div>
      </footer>

      {/* Client Auth Modal */}
      {showClientAuth && (
        <ClientAuthModal
          onSuccess={handleClientLoginSuccess}
          onClose={() => setShowClientAuth(false)}
          initialExpiredMessage={expiredNotice}
        />
      )}
    </div>
  );
}

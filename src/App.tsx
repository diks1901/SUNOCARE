import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Pill,
  ShieldAlert,
  Mic,
  Clock,
  FileText,
  Share2,
  Shield,
  PhoneCall,
  Menu,
  X,
} from 'lucide-react';
import { AdrReportView } from './components/AdrReportView';
import { CareRelayView } from './components/CareRelayView';
import { DashboardView } from './components/DashboardView';
import { DoseGuardView } from './components/DoseGuardView';
import { EmergencyBannerModal } from './components/EmergencyBannerModal';
import { MedicineDetailView } from './components/MedicineDetailView';
import { MedicineRegistryView } from './components/MedicineRegistryView';
import { OnboardingView } from './components/OnboardingView';
import { PrivacySettingsView } from './components/PrivacySettingsView';
import { TimelineView } from './components/TimelineView';
import { VoiceInterviewView } from './components/VoiceInterviewView';
import { buildFictionalDemoState } from './data/demoCase';
import { runDoseGuard } from './domain/doseGuard';
import {
  clearAllRecords,
  createEmptyState,
  deleteMedicineRecord,
  deleteSymptomReport,
  deleteTimelineEventRecord,
  DEMO_STORAGE_KEY,
  loadStateFromStorage,
  PERSONAL_STORAGE_KEY,
  saveStateToStorage,
  upsertMedicine,
  upsertReport,
  upsertTimelineEvent,
} from './domain/storage';
import { buildTimelineFromRecords } from './domain/timelineEngine';
import { TRANSLATIONS } from './i18n/translations';
import {
  AppRoute,
  CatalogueMedicine,
  EmergencyCheckResult,
  OverlapResolutionStatus,
  RegisteredMedicine,
  SunocareRecordsState,
  SupportedLanguage,
  SymptomReport,
  TimelineEvent,
  UserRole,
} from './types/sunocare';

export default function App() {
  const [state, setState] = useState<SunocareRecordsState>(() => {
    if (typeof window === 'undefined') return createEmptyState(false);
    return loadStateFromStorage(window.localStorage, PERSONAL_STORAGE_KEY);
  });

  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [detailCatalogue, setDetailCatalogue] = useState<CatalogueMedicine | null>(null);
  const [detailRegistered, setDetailRegistered] = useState<RegisteredMedicine | null>(null);
  const [adrReportId, setAdrReportId] = useState<string | undefined>(undefined);
  const [careRelayReportId, setCareRelayReportId] = useState<string | undefined>(undefined);

  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [emergencyAlert, setEmergencyAlert] = useState<EmergencyCheckResult | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (state.isDemoMode) {
      saveStateToStorage(window.localStorage, state, DEMO_STORAGE_KEY);
    } else {
      saveStateToStorage(window.localStorage, state, PERSONAL_STORAGE_KEY);
    }
  }, [state]);

  const lang = state.consent.language;
  const t = TRANSLATIONS[lang];

  const { findings: doseGuardFindings, collisions } = useMemo(
    () => runDoseGuard(state.medicines, state.overlapResolutions),
    [state.medicines, state.overlapResolutions]
  );

  const mergedTimeline = useMemo(
    () => buildTimelineFromRecords(state.medicines, state.reports, state.timelineEvents),
    [state.medicines, state.reports, state.timelineEvents]
  );

  const navigateTo = (next: AppRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
  };

  const handleAcceptConsent = ({
    role,
    language,
    patientName,
  }: {
    role: UserRole;
    language: SupportedLanguage;
    patientName: string;
  }) => {
    const personal = loadStateFromStorage(window.localStorage, PERSONAL_STORAGE_KEY);
    setState({
      ...personal,
      isDemoMode: false,
      patientName: patientName || personal.patientName,
      consent: {
        ...personal.consent,
        accepted: true,
        acceptedAt: new Date().toISOString(),
        role,
        language,
      },
    });
    setRoute('dashboard');
  };

  const handleLoadDemoCase = ({
    role,
    language,
  }: {
    role: UserRole;
    language: SupportedLanguage;
  }) => {
    const demo = buildFictionalDemoState(language, role);
    saveStateToStorage(window.localStorage, demo, DEMO_STORAGE_KEY);
    setAdrReportId(undefined);
    setCareRelayReportId(undefined);
    setState(demo);
    setRoute('dashboard');
  };

  const handleExitDemo = () => {
    window.localStorage.removeItem(DEMO_STORAGE_KEY);
    const personal = loadStateFromStorage(window.localStorage, PERSONAL_STORAGE_KEY);
    setAdrReportId(undefined);
    setCareRelayReportId(undefined);
    setState(personal);
    setRoute('dashboard');
  };

  const handleResolveOverlap = (overlapId: string, status: OverlapResolutionStatus) => {
    setState((prev) => ({
      ...prev,
      overlapResolutions: {
        ...prev.overlapResolutions,
        [overlapId]: status,
      },
    }));
  };

  const handleTriggerEmergencyAlert = (result: EmergencyCheckResult) => {
    setEmergencyAlert(result);
    setEmergencyModalOpen(true);
  };

  if (!state.consent.accepted) {
    return (
      <>
        <OnboardingView
          initialLanguage={state.consent.language}
          initialRole={state.consent.role}
          onAcceptConsent={handleAcceptConsent}
          onLoadDemoCase={handleLoadDemoCase}
          onOpenEmergency={() => {
            setEmergencyAlert(null);
            setEmergencyModalOpen(true);
          }}
        />
        <EmergencyBannerModal
          isOpen={emergencyModalOpen}
          language={lang}
          detectedAlert={emergencyAlert}
          onClose={() => setEmergencyModalOpen(false)}
        />
      </>
    );
  }

  const navItems: { id: AppRoute; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'voice-interview', label: t.nav.voice, icon: Mic },
    { id: 'medicines', label: t.nav.medicines, icon: Pill },
    { id: 'doseguard', label: t.nav.doseguard, icon: ShieldAlert },
    { id: 'timeline', label: t.nav.timeline, icon: Clock },
    { id: 'adr-report', label: t.nav.report, icon: FileText },
    { id: 'carerelay', label: t.nav.carerelay, icon: Share2 },
    { id: 'privacy', label: t.nav.privacy, icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="font-display text-xl font-bold tracking-tight text-[#0F5C5E] whitespace-nowrap"
          >
            SUNOCARE
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              route === item.id ||
              (route === 'medicine-detail' && item.id === 'medicines');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-base font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F5C5E] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          <label className="block text-xs font-semibold text-slate-600">
            Language
            <select
              value={lang}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  consent: { ...prev.consent, language: e.target.value as SupportedLanguage },
                }))
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
            >
              <option value="en-IN">English (en-IN)</option>
              <option value="hi-IN">हिन्दी (hi-IN)</option>
              <option value="kn-IN">ಕನ್ನಡ (kn-IN)</option>
            </select>
          </label>
          <p className="text-xs text-slate-500">
            Local browser prototype · Not a medical device
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 lg:hidden"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <span className="font-display text-lg font-bold tracking-tight text-[#0F5C5E] lg:hidden whitespace-nowrap shrink-0">
                SUNOCARE
              </span>
              <span className="hidden text-sm font-medium text-slate-600 lg:inline truncate">
                {navItems.find((n) => n.id === route)?.label ?? 'Medicine Intelligence'}
                {state.patientName ? ` · ${state.patientName}` : ''}
              </span>
            </div>

            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <button
                type="button"
                onClick={() => navigateTo('voice-interview')}
                className="hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
              >
                {t.nav.voice}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('medicines')}
                className="hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
              >
                {t.nav.medicines}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('doseguard')}
                className="hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
              >
                {t.nav.doseguard}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('carerelay')}
                className="hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
              >
                {t.nav.carerelay}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setEmergencyAlert(null);
                setEmergencyModalOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap shrink-0"
            >
              <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.urgentHelpButton}</span>
            </button>
          </div>

          {mobileMenuOpen && (
            <nav
              aria-label="Mobile navigation"
              className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
            >
              <div className="grid grid-cols-2 gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap ${
                        active ? 'bg-[#0F5C5E] text-white' : 'bg-slate-50 text-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 border-t border-slate-200 pt-3">
                <select
                  aria-label="Select language"
                  value={lang}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      consent: { ...prev.consent, language: e.target.value as SupportedLanguage },
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium"
                >
                  <option value="en-IN">English (en-IN)</option>
                  <option value="hi-IN">हिन्दी (hi-IN)</option>
                  <option value="kn-IN">ಕನ್ನಡ (kn-IN)</option>
                </select>
              </div>
            </nav>
          )}
        </header>

        {state.isDemoMode && (
          <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 sm:px-6">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-amber-950">
              <p className="font-semibold">{t.demoBanner}</p>
              <button
                type="button"
                onClick={handleExitDemo}
                className="min-h-[36px] rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100 whitespace-nowrap"
              >
                {t.exitDemo}
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {route === 'dashboard' && (
            <DashboardView
              language={lang}
              patientName={state.patientName}
              medicines={state.medicines}
              reports={state.reports}
              collisions={collisions}
              doseGuardFindings={doseGuardFindings}
              timelineEvents={mergedTimeline}
              onNavigate={navigateTo}
              onSearchMedicine={(q) => {
                setSearchQuery(q);
                navigateTo('medicines');
              }}
            />
          )}

          {route === 'medicines' && (
            <MedicineRegistryView
              initialQuery={searchQuery}
              medicines={state.medicines}
              onSaveMedicine={(med) =>
                setState((prev) => upsertMedicine(prev, { ...med, caseId: med.caseId ?? prev.caseId }))
              }
              onDeleteMedicine={(id) => setState((prev) => deleteMedicineRecord(prev, id))}
              onInspectCatalogue={(cat) => {
                setDetailCatalogue(cat);
                setDetailRegistered(null);
                navigateTo('medicine-detail');
              }}
              onInspectRegistered={(med) => {
                setDetailRegistered(med);
                setDetailCatalogue(null);
                navigateTo('medicine-detail');
              }}
            />
          )}

          {route === 'medicine-detail' && (
            <MedicineDetailView
              language={lang}
              catalogueMedicine={detailCatalogue}
              registeredMedicine={detailRegistered}
              onBack={() => navigateTo('medicines')}
              onOpenCatalogueMedicine={(cat) => {
                setDetailCatalogue(cat);
                setDetailRegistered(null);
              }}
            />
          )}

          {route === 'doseguard' && (
            <DoseGuardView
              medicines={state.medicines}
              findings={doseGuardFindings}
              collisions={collisions}
              onResolveOverlap={handleResolveOverlap}
              onGoToMedicines={() => navigateTo('medicines')}
            />
          )}

          {route === 'voice-interview' && (
            <VoiceInterviewView
              caseId={state.caseId}
              language={lang}
              patientName={state.patientName}
              medicines={state.medicines}
              readAloudEnabled={state.consent.readAloudEnabled}
              onToggleReadAloud={() =>
                setState((prev) => ({
                  ...prev,
                  consent: { ...prev.consent, readAloudEnabled: !prev.consent.readAloudEnabled },
                }))
              }
              onSaveReport={(rep: SymptomReport) => {
                setState((prev) => upsertReport(prev, rep));
                setAdrReportId(rep.id);
                setCareRelayReportId(rep.id);
              }}
              onTriggerEmergencyAlert={handleTriggerEmergencyAlert}
              onOpenAdrReport={(reportId) => {
                if (reportId) {
                  setAdrReportId(reportId);
                  setCareRelayReportId(reportId);
                }
                navigateTo('adr-report');
              }}
            />
          )}

          {route === 'timeline' && (
            <TimelineView
              timelineEvents={mergedTimeline}
              medicines={state.medicines}
              onSaveManualEvent={(ev: TimelineEvent) =>
                setState((prev) =>
                  upsertTimelineEvent(prev, { ...ev, caseId: ev.caseId ?? state.caseId })
                )
              }
              onDeleteManualEvent={(id: string) =>
                setState((prev) => deleteTimelineEventRecord(prev, id))
              }
            />
          )}

          {route === 'adr-report' && (
            <AdrReportView
              caseId={state.caseId}
              patientName={state.patientName}
              medicines={state.medicines}
              reports={state.reports}
              timelineEvents={mergedTimeline}
              initialReportId={adrReportId}
              onSaveReport={(rep) => setState((prev) => upsertReport(prev, rep))}
              onDeleteReport={(id) => {
                setState((prev) => deleteSymptomReport(prev, id));
                if (adrReportId === id) setAdrReportId(undefined);
                if (careRelayReportId === id) setCareRelayReportId(undefined);
              }}
              onOpenCareRelay={(reportId) => {
                setCareRelayReportId(reportId);
                navigateTo('carerelay');
              }}
              onTriggerEmergencyAlert={handleTriggerEmergencyAlert}
            />
          )}

          {route === 'carerelay' && (
            <CareRelayView
              caseId={state.caseId}
              language={lang}
              medicines={state.medicines}
              reports={state.reports}
              timelineEvents={mergedTimeline}
              initialReportId={careRelayReportId}
            />
          )}

          {route === 'privacy' && (
            <PrivacySettingsView
              state={state}
              onChangeLanguage={(nextLang) =>
                setState((prev) => ({
                  ...prev,
                  consent: { ...prev.consent, language: nextLang },
                }))
              }
              onToggleReadAloud={() =>
                setState((prev) => ({
                  ...prev,
                  consent: { ...prev.consent, readAloudEnabled: !prev.consent.readAloudEnabled },
                }))
              }
              onDeleteMedicine={(id) => setState((prev) => deleteMedicineRecord(prev, id))}
              onDeleteReport={(id) => setState((prev) => deleteSymptomReport(prev, id))}
              onRevokeConsent={() =>
                setState((prev) => ({
                  ...prev,
                  consent: { ...prev.consent, accepted: false },
                }))
              }
              onClearAll={() => {
                const fresh = clearAllRecords(window.localStorage, true);
                setState(fresh);
              }}
            />
          )}
        </main>
      </div>

      <EmergencyBannerModal
        isOpen={emergencyModalOpen}
        language={lang}
        detectedAlert={emergencyAlert}
        onClose={() => setEmergencyModalOpen(false)}
      />
    </div>
  );
}

import { useState } from 'react';
import {
  Mic,
  Search,
  Pill,
  ShieldAlert,
  FileText,
  Clock,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AppRoute,
  CollisionOverlap,
  DoseGuardFinding,
  RegisteredMedicine,
  SupportedLanguage,
  SymptomReport,
  TimelineEvent,
} from '../types/sunocare';

interface DashboardViewProps {
  language: SupportedLanguage;
  patientName: string;
  medicines: RegisteredMedicine[];
  reports: SymptomReport[];
  collisions: CollisionOverlap[];
  doseGuardFindings: DoseGuardFinding[];
  timelineEvents: TimelineEvent[];
  onNavigate: (route: AppRoute) => void;
  onSearchMedicine: (query: string) => void;
}

export function DashboardView({
  language,
  patientName,
  medicines,
  reports,
  collisions,
  doseGuardFindings,
  timelineEvents,
  onNavigate,
  onSearchMedicine,
}: DashboardViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const t = TRANSLATIONS[language].dashboard;

  const pendingReportsCount = reports.filter((r) => r.status === 'draft').length;
  const unresolvedOverlapCount = collisions.filter((c) => c.resolution === 'unresolved').length;
  const recentTimeline = [...timelineEvents].slice(-4).reverse();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchMedicine(searchInput.trim());
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-8">
            <p className="text-sm font-medium text-[#0F5C5E]">
              {t.welcomePrefix}{patientName ? `, ${patientName}` : ''} · {TRANSLATIONS[language].tagline}
            </p>
            <h1 className="font-display text-2xl font-bold leading-snug text-slate-900 sm:text-3xl text-balance">
              {t.heroTitle}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-700">
              {t.heroDesc}
            </p>
          </div>
          <div className="flex flex-col items-stretch gap-3 lg:col-span-4 lg:items-end">
            <button
              type="button"
              onClick={() => onNavigate('voice-interview')}
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-3 rounded-xl bg-[#0F5C5E] px-6 py-3.5 text-lg font-semibold text-white transition-colors hover:bg-[#0B4648] lg:w-auto whitespace-nowrap"
            >
              <Mic className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span>{t.talkButton}</span>
            </button>
            <p className="text-xs text-slate-500 lg:text-right">
              English · हिन्दी · ಕನ್ನಡ · Editable text always available
            </p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-[#FAF9F6] pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-500 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[48px] rounded-xl border border-[#0F5C5E] bg-white px-5 py-2.5 text-base font-semibold text-[#0F5C5E] transition-colors hover:bg-[#0F5C5E]/5 whitespace-nowrap shrink-0"
          >
            {t.searchButton}
          </button>
        </form>
      </section>

      <section aria-label="Medicine and safety summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('medicines')}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0F5C5E]/50"
        >
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-medium">{t.statMedicines}</span>
            <Pill className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{medicines.length}</p>
          <span className="mt-2 text-xs text-slate-500">Confirmed in your local list</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('doseguard')}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0F5C5E]/50"
        >
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-medium">{t.statOverlaps}</span>
            <ShieldAlert
              className={`h-5 w-5 ${unresolvedOverlapCount > 0 ? 'text-amber-700' : 'text-[#0F5C5E]'}`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{collisions.length}</p>
          <span className="mt-2 text-xs text-slate-600">
            {doseGuardFindings.length} total DoseGuard check(s)
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('adr-report')}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0F5C5E]/50"
        >
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-medium">{t.statReports}</span>
            <FileText className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {reports.length}
          </p>
          <span className="mt-2 text-xs text-slate-500 tabular-nums">
            {pendingReportsCount} draft · {reports.length - pendingReportsCount} ready
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('timeline')}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0F5C5E]/50"
        >
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-medium">{t.statTimeline}</span>
            <Clock className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{timelineEvents.length}</p>
          <span className="mt-2 text-xs text-slate-500">Chronological medicine & symptom events</span>
        </button>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">{t.recentTimelineTitle}</h2>
            <button
              type="button"
              onClick={() => onNavigate('timeline')}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F5C5E] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View full timeline</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {recentTimeline.length === 0 ? (
            <div className="py-8 text-base text-slate-600">
              <p>{t.noTimelineYet}</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {recentTimeline.map((ev) => (
                <li key={ev.id} className="py-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-medium text-slate-700">
                      {ev.date || 'Date not set'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {ev.sourceKind === 'patient-reported'
                        ? 'Patient-reported observation'
                        : 'Medicine record'}
                    </span>
                  </div>
                  <p className="mt-1 text-base font-semibold text-slate-900">{ev.title}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{ev.details}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="border-b border-slate-200 pb-4 text-lg font-semibold text-slate-900">
            Quick Actions
          </h2>
          <div className="mt-4 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('medicines')}
              className="flex min-h-[52px] w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-base font-medium text-slate-900 transition-colors hover:bg-slate-50"
            >
              <span className="flex items-center gap-3">
                <Plus className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
                <span>{t.quickAddMedicine}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('voice-interview')}
              className="flex min-h-[52px] w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-base font-medium text-slate-900 transition-colors hover:bg-slate-50"
            >
              <span className="flex items-center gap-3">
                <Mic className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
                <span>Report a Symptom by Voice</span>
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('doseguard')}
              className="flex min-h-[52px] w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-base font-medium text-slate-900 transition-colors hover:bg-slate-50"
            >
              <span className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
                <span>{t.quickCheckSafety}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('adr-report')}
              className="flex min-h-[52px] w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-base font-medium text-slate-900 transition-colors hover:bg-slate-50"
            >
              <span className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
                <span>{t.quickViewReports}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

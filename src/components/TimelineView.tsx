import { useState } from 'react';
import { Clock, Plus, Pencil, Trash2, Info } from 'lucide-react';
import { getCatalogueMedicineById } from '../data/medicineCatalogue';
import { detectTemporalOverlaps } from '../domain/timelineEngine';
import { RegisteredMedicine, TimelineEvent, TimelineEventType } from '../types/sunocare';

interface TimelineViewProps {
  timelineEvents: TimelineEvent[];
  medicines: RegisteredMedicine[];
  onSaveManualEvent: (event: TimelineEvent) => void;
  onDeleteManualEvent: (eventId: string) => void;
}

export function TimelineView({
  timelineEvents,
  medicines,
  onSaveManualEvent,
  onDeleteManualEvent,
}: TimelineViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [type, setType] = useState<TimelineEventType>('symptom-onset');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');

  const overlapGroups = detectTemporalOverlaps(timelineEvents);

  const documentedEffectsByMed = medicines
    .map((m) => {
      const cat = getCatalogueMedicineById(m.catalogueId);
      if (!cat || !cat.intelligence.hasVerifiedInfo) return null;
      return {
        medicineName: m.displayName,
        effects: cat.intelligence.sourceClassifiedCommonEffects,
        jurisdiction: cat.intelligence.source?.jurisdiction ?? 'US DailyMed',
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const startEdit = (ev: TimelineEvent) => {
    setEditingId(ev.id);
    setDate(ev.date);
    setType(ev.type);
    setTitle(ev.title);
    setDetails(ev.details);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSaveManualEvent({
      id: editingId ?? `tl_manual_${Date.now()}`,
      date,
      type,
      sourceKind: type === 'symptom-onset' ? 'patient-reported' : 'medicine-record',
      title: title.trim(),
      details: details.trim(),
      editable: true,
    });
    setEditingId(null);
    setTitle('');
    setDetails('');
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Patient Reaction Timeline
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-700">
          Chronological view of your medicine start dates, medicine changes, and patient-reported symptoms. Temporal overlap shows timing only and never confirms that a medicine caused an event.
        </p>
      </section>

      {overlapGroups.length > 0 && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50/70 p-6">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-amber-950">
                Temporal Overlaps Observed ({overlapGroups.length})
              </h2>
              {overlapGroups.map((group) => (
                <div key={group.id} className="border-t border-amber-200 pt-3 first:border-t-0 first:pt-0">
                  <p className="text-sm font-semibold text-amber-950 font-mono-tabular">
                    Window: {group.dateLabel}
                  </p>
                  <p className="mt-1 text-base text-amber-950">{group.neutralNote}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
                    {group.events.map((ev) => (
                      <li key={ev.id}>
                        <span className="font-mono-tabular">{ev.date}</span> · {ev.title}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
            <Clock className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900">
              Patient-Reported & Medicine Events ({timelineEvents.length})
            </h2>
          </div>

          {timelineEvents.length === 0 ? (
            <p className="mt-4 text-base text-slate-600">
              No timeline events yet. Register a medicine, complete a voice interview, or add a note below.
            </p>
          ) : (
            <ol className="mt-4 divide-y divide-slate-200">
              {timelineEvents.map((ev) => (
                <li key={ev.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-tabular font-semibold text-slate-800">
                        {ev.date || 'Date not set'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {ev.sourceKind === 'patient-reported'
                          ? 'Patient-reported'
                          : 'Medicine record'}
                      </span>
                    </div>
                    <p className="mt-1 text-base font-semibold text-slate-900">{ev.title}</p>
                    {ev.details && <p className="mt-0.5 text-sm text-slate-600">{ev.details}</p>}
                  </div>
                  {ev.editable && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(ev)}
                        aria-label={`Edit ${ev.title}`}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteManualEvent(ev.id)}
                        aria-label={`Delete ${ev.title}`}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="space-y-6 lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? 'Correct Timeline Entry' : 'Add Timeline Observation'}
            </h2>
            <div>
              <label className="block text-sm font-semibold text-slate-800">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800">Event Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TimelineEventType)}
                className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
              >
                <option value="symptom-onset">Patient-reported symptom</option>
                <option value="medicine-start">Medicine start</option>
                <option value="medicine-change">Medicine change / restart</option>
                <option value="other-medicine">Other observation / medicine</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Ankle swelling noticed in evening"
                required
                className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800">Details</label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Duration, time of day, or notes..."
                className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base"
              />
            </div>
            <div className="flex gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setTitle('');
                    setDetails('');
                  }}
                  className="min-h-[46px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F5C5E] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#0B4648] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{editingId ? 'Save Correction' : 'Add to Timeline'}</span>
              </button>
            </div>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Source-Documented Effects (Separate Reference)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Kept strictly separate from your personal timeline. A documented label effect does not establish causation.
            </p>
            {documentedEffectsByMed.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">
                No registered medicines have verified DailyMed reference labels in this prototype.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {documentedEffectsByMed.map((entry) => (
                  <div key={entry.medicineName} className="border-t border-slate-200 pt-3 first:border-t-0 first:pt-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {entry.medicineName} · {entry.jurisdiction}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {entry.effects.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

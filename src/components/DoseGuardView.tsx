import { ShieldAlert, CheckCircle2, HelpCircle, Layers } from 'lucide-react';
import {
  CollisionOverlap,
  DoseGuardFinding,
  OverlapResolutionStatus,
  RegisteredMedicine,
} from '../types/sunocare';

interface DoseGuardViewProps {
  medicines: RegisteredMedicine[];
  findings: DoseGuardFinding[];
  collisions: CollisionOverlap[];
  onResolveOverlap: (overlapId: string, status: OverlapResolutionStatus) => void;
  onGoToMedicines: () => void;
}

export function DoseGuardView({
  medicines,
  findings,
  collisions,
  onResolveOverlap,
  onGoToMedicines,
}: DoseGuardViewProps) {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          DoseGuard & Ingredient Collision Guard
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-700">
          Rule-based safety checks for duplicate active ingredients (including hidden ingredients inside combination medicines), missing strengths or schedules, and mismatches between instructions.
        </p>
        <p className="mt-3 text-sm font-medium text-slate-800">
          Important: DoseGuard is NOT a prescribing engine or dosage calculator. Never stop, start, reduce, or increase any medicine without consulting your doctor or pharmacist.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
          <Layers className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">
            Ingredient Collision Guard ({collisions.length})
          </h2>
        </div>

        {collisions.length === 0 ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-emerald-950">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <p className="text-base">
              {medicines.length < 2
                ? 'Add at least two medicines to check for shared active ingredients across prescriptions.'
                : 'No overlapping active ingredients detected across your registered medicines.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {collisions.map((col) => (
              <div
                key={col.id}
                className="rounded-xl border border-amber-300 bg-amber-50/60 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-base font-bold text-slate-900">
                    Shared Active Ingredient: {col.ingredientName}
                  </p>
                  <span className="text-xs font-semibold text-amber-900">
                    Status: {col.resolution === 'unresolved' ? 'Needs your confirmation' : col.resolution}
                  </span>
                </div>
                <p className="mt-2 text-base text-slate-800">{col.explanation}</p>
                <p className="mt-1.5 text-sm font-medium text-amber-950">{col.promptMessage}</p>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => onResolveOverlap(col.id, 'same-medicine')}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                      col.resolution === 'same-medicine'
                        ? 'border-[#0F5C5E] bg-[#0F5C5E] text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    Same medicine
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveOverlap(col.id, 'separate-prescriptions')}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                      col.resolution === 'separate-prescriptions'
                        ? 'border-[#0F5C5E] bg-[#0F5C5E] text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    Separate prescriptions
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveOverlap(col.id, 'unsure')}
                    className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                      col.resolution === 'unsure'
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    Unsure — ask doctor
                  </button>
                </div>
                <p className="mt-3 text-xs text-slate-600">
                  Both medicine records remain preserved until reviewed with a healthcare professional.
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-[#0F5C5E]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900">
              DoseGuard Instruction & Identity Checks ({findings.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoToMedicines}
            className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Edit Medicines
          </button>
        </div>

        {findings.length === 0 ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-emerald-950">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <p className="text-base">
              All registered medicines have confirmed identities, strengths, and clear schedules with no detected mismatches.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {findings.map((finding) => (
              <li key={finding.id} className="py-4">
                <div className="flex items-start gap-3">
                  <HelpCircle
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      finding.severity === 'caution' ? 'text-amber-700' : 'text-[#0F5C5E]'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-base font-semibold text-slate-900">{finding.title}</p>
                    <p className="mt-1 text-base text-slate-700">{finding.description}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Entries involved: {finding.affectedMedicineNames.join(', ')}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

import React from 'react';
import { Check, XCircle, Archive } from 'lucide-react';
import type { CaseStatus } from '../lib/types';

const HAPPY_PATH: CaseStatus[] = [
  'Reported',
  'Matched',
  'Claimed',
  'Verifying',
  'Pending Review',
  'Approved',
  'Returned',
];

export const StatusTimeline: React.FC<{ status: CaseStatus }> = ({ status }) => {
  if (status === 'Rejected' || status === 'Archived') {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium">
        {status === 'Rejected' ? (
          <>
            <XCircle className="h-4 w-4 text-rose-600" />
            <span className="text-rose-700">Case Status: Rejected</span>
          </>
        ) : (
          <>
            <Archive className="h-4 w-4 text-slate-600" />
            <span className="text-slate-700">Case Status: Archived (30+ days)</span>
          </>
        )}
      </div>
    );
  }

  const activeIdx = HAPPY_PATH.indexOf(status);

  return (
    <div className="py-1">
      <ol className="flex flex-wrap items-center gap-1.5">
        {HAPPY_PATH.map((step, idx) => {
          const done = idx < activeIdx || (status === 'Returned' && idx === HAPPY_PATH.length - 1);
          const current = idx === activeIdx && status !== 'Returned';

          return (
            <li key={step} className="flex items-center gap-1.5">
              <div
                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  done
                    ? 'bg-emerald-100 text-emerald-800'
                    : current
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {done && <Check className="h-3 w-3" />}
                <span>{step}</span>
              </div>
              {idx < HAPPY_PATH.length - 1 && (
                <span className="text-xs text-slate-300">→</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};

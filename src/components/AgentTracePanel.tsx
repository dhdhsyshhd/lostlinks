import React from 'react';
import { Bot } from 'lucide-react';
import type { AgentTraceStep } from '../lib/types';

export const AgentTracePanel: React.FC<{
  traces: AgentTraceStep[];
  title?: string;
}> = ({ traces, title = 'Agent Trace' }) => {
  if (traces.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-slate-100 shadow-sm">
      <div className="mb-2.5 flex items-center gap-2">
        <Bot className="h-4 w-4 text-indigo-400" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
          {title}
        </h3>
      </div>
      <ul className="space-y-2">
        {traces.map((step, idx) => (
          <li
            key={`${step.agent}-${step.timestamp}-${idx}`}
            className="flex flex-col gap-0.5 rounded-lg bg-slate-800/70 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <span className="font-mono font-semibold text-emerald-400">{step.agent}:</span>{' '}
              <span className="text-slate-200">{step.summary}</span>
            </div>
            <span className="shrink-0 font-mono text-[10px] text-slate-400">
              {new Date(step.timestamp).toLocaleTimeString()}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

import React from 'react';
import { ArrowRight, CheckCircle2, MapPin, Shield, Sparkles } from 'lucide-react';
import { AgentTracePanel } from '../components/AgentTracePanel';
import { useLostLinkStore } from '../lib/store';

export const MatchesPage: React.FC = () => {
  const {
    state,
    setCurrentPage,
    startClaimVerification,
    findMatchesForReport,
  } = useLostLinkStore();

  const activeReport =
    state.lostReports.find((r) => r.id === state.activeLostReportId) ??
    state.lostReports[0];

  if (!activeReport) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <Sparkles className="mx-auto h-10 w-10 text-indigo-400" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">No Lost Report Active</h2>
        <p className="mt-1 text-sm text-slate-600">
          Report a lost item or click Run Demo on Home to see AI match suggestions.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setCurrentPage('report-lost')}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Report Lost Item
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage('home')}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const candidates =
    state.lastMatches.length > 0
      ? state.lastMatches
      : findMatchesForReport(activeReport.id);

  return (
    <div className="space-y-6">
      {/* Lost Report Summary (Privacy-safe: privateUniqueMark NOT rendered in public/match view) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <img
              src={activeReport.photoDataUrl}
              alt={activeReport.title}
              className="h-20 w-24 shrink-0 rounded-xl border border-slate-200 object-cover bg-slate-50"
            />
            <div>
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                Your Lost Report • {activeReport.category}
              </span>
              <h1 className="mt-1 text-lg font-bold text-slate-900">{activeReport.title}</h1>
              <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{activeReport.description}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> Zone: {activeReport.zone}
                </span>
                <span>Lost: {new Date(activeReport.timeLost).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage('report-lost')}
            className="self-start rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-center"
          >
            New Search
          </button>
        </div>
      </section>

      {/* Candidates List (Top 3 > 40%) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Top AI Match Candidates ({candidates.length} scoring &gt;40%)
          </h2>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Shield className="h-3.5 w-3.5 text-emerald-600" />
            <span>Exact desks &amp; hidden details stay protected until verified</span>
          </div>
        </div>

        {candidates.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No found items scored above 40% within the 7-day window.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try adjusting the category or lost time, or check back as campus desks log new items.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {candidates.map((cand, index) => {
              const found = state.foundItems.find((f) => f.id === cand.foundItemId);
              if (!found) return null;

              return (
                <div
                  key={cand.foundItemId}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    {/* Side-by-side photo comparison */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-2">
                        <div className="text-center">
                          <img
                            src={activeReport.photoDataUrl}
                            alt="Lost item"
                            className="h-20 w-24 rounded-xl border border-slate-200 object-cover bg-slate-50"
                          />
                          <span className="mt-1 block text-[10px] font-medium text-slate-500">
                            Lost
                          </span>
                        </div>
                        <span className="text-xs font-bold text-slate-400">vs</span>
                        <div className="text-center">
                          <img
                            src={found.photoDataUrl}
                            alt={found.title}
                            className="h-20 w-24 rounded-xl border border-indigo-200 object-cover bg-slate-50"
                          />
                          <span className="mt-1 block text-[10px] font-medium text-indigo-600">
                            Found #{index + 1}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                            Match strength: {cand.score}%
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            AI estimate
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-slate-900">{found.title}</h3>

                        <ul className="space-y-1">
                          {cand.reasons.map((reason, rIdx) => (
                            <li
                              key={rIdx}
                              className="flex items-center gap-1.5 text-xs text-slate-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-col items-stretch gap-2 sm:items-end">
                      <button
                        type="button"
                        onClick={() => startClaimVerification(found.id)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
                      >
                        <span>Claim this item</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <span className="text-center text-[11px] text-slate-500 sm:text-right">
                        {found.hiddenDetails.length} ownership questions required
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Agent Trace Panel */}
      <AgentTracePanel traces={state.agentTrace} title="AI Agent Pipeline Trace" />
    </div>
  );
};

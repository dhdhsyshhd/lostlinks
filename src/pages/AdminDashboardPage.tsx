import React, { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  Save,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { StatusTimeline } from '../components/StatusTimeline';
import { useLostLinkStore } from '../lib/store';
import type { ClaimCase } from '../lib/types';

type AdminTab = 'Pending Review' | 'Approved' | 'Returned' | 'Archived';

export const AdminDashboardPage: React.FC = () => {
  const {
    state,
    setRole,
    setCurrentPage,
    approveClaim,
    rejectClaim,
    requestMoreInfo,
    updateStorageLocation,
    runExpiryCheck,
    recordCaseViewed,
  } = useLostLinkStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('Pending Review');
  const [rejectReasonByCase, setRejectReasonByCase] = useState<Record<string, string>>({});
  const [infoNoteByCase, setInfoNoteByCase] = useState<Record<string, string>>({});
  const [storageDrafts, setStorageDrafts] = useState<Record<string, string>>({});
  const [expiryBanner, setExpiryBanner] = useState<string | null>(null);
  const [expandedAudit, setExpandedAudit] = useState<Record<string, boolean>>({});

  if (state.currentRole !== 'admin') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
        <ShieldCheck className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Admin Role Required</h2>
        <p className="mt-1 text-sm text-slate-600">
          Switch to the <strong>Admin</strong> role (Dr. Elena Vance) to inspect verification
          counts, fraud flags, private marks, and approve or reject claims.
        </p>
        <button
          type="button"
          onClick={() => setRole('admin')}
          className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
        >
          Switch to Admin
        </button>
      </div>
    );
  }

  const handleRunExpiry = () => {
    const res = runExpiryCheck();
    setExpiryBanner(
      `Expiry check complete: archived ${res.archivedCount} item(s) older than 30 days, sent ${res.reminderCount} reminder(s) for unclaimed items older than 7 days.`
    );
  };

  const filteredClaims = state.claims.filter((c) => {
    if (activeTab === 'Archived') {
      return c.status === 'Archived' || c.status === 'Rejected';
    }
    return c.status === activeTab;
  });

  const archivedInventory = state.foundItems.filter((i) => i.archived);

  const tabCounts: Record<AdminTab, number> = {
    'Pending Review': state.claims.filter((c) => c.status === 'Pending Review').length,
    Approved: state.claims.filter((c) => c.status === 'Approved').length,
    Returned: state.claims.filter((c) => c.status === 'Returned').length,
    Archived:
      state.claims.filter((c) => c.status === 'Archived' || c.status === 'Rejected').length +
      archivedInventory.length,
  };

  const renderCaseCard = (c: ClaimCase) => {
    const lost = state.lostReports.find((r) => r.id === c.lostReportId);
    const found = state.foundItems.find((f) => f.id === c.foundItemId);
    if (!found) return null;

    const storageVal = storageDrafts[found.id] ?? found.storageLocation;
    const isAuditOpen = expandedAudit[c.id] ?? false;

    return (
      <div
        key={c.id}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        {/* Top Row: Status + Fraud Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <span className="font-mono text-xs text-slate-400">{c.id}</span>
            <h3 className="text-base font-bold text-slate-900">{found.title}</h3>
            <p className="text-xs text-slate-500">
              Claimant: {c.claimantName} ({c.claimantEmail})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {c.fraudFlags.length === 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Fraud check: No flags</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>{c.fraudFlags.length} Fraud Flag(s)</span>
              </span>
            )}
          </div>
        </div>

        <StatusTimeline status={c.status} />

        {/* Photos + Match Info */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <div className="flex items-center gap-3">
              {lost && (
                <img
                  src={lost.photoDataUrl}
                  alt="Lost"
                  className="h-16 w-20 rounded-lg border border-slate-200 object-cover bg-white"
                />
              )}
              <img
                src={found.photoDataUrl}
                alt={found.title}
                className="h-16 w-20 rounded-lg border border-indigo-200 object-cover bg-white"
              />
              <div>
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                  Match strength: {c.matchScore}% (AI estimate)
                </span>
                <ul className="mt-1.5 space-y-0.5 text-xs text-slate-600">
                  {c.matchReasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Staff/Admin Only Private Cross-Check */}
            <div className="space-y-1.5 rounded-lg border border-amber-200/70 bg-amber-50/70 p-2.5 text-xs">
              <div className="flex items-center gap-1 font-semibold text-amber-900">
                <Lock className="h-3.5 w-3.5" />
                <span>Admin/Staff Private Verification Cross-Check</span>
              </div>
              <p className="text-slate-700">
                <strong>Student private mark:</strong>{' '}
                {lost?.privateUniqueMark || 'None provided'}
              </p>
              <div className="text-slate-700">
                <strong>Found hidden details:</strong>
                <ul className="ml-4 list-disc">
                  {found.hiddenDetails.map((hd) => (
                    <li key={hd.id}>{hd.fact}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Verification Counts & Answers + Editable Storage */}
          <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Verification Counts
              </span>
              <div className="flex gap-1.5 text-xs font-bold">
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-800">
                  {c.verificationCounts.correct} Correct
                </span>
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-800">
                  {c.verificationCounts.partial} Partial
                </span>
                <span className="rounded-md bg-rose-100 px-2 py-0.5 text-rose-800">
                  {c.verificationCounts.wrong} Wrong
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              {c.verificationAnswers.map((ans) => (
                <div
                  key={ans.questionId}
                  className="rounded-lg border border-slate-200 bg-white p-2 text-xs"
                >
                  <p className="font-medium text-slate-700">{ans.question}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-slate-900">
                      Answer: <strong>&ldquo;{ans.studentAnswer}&rdquo;</strong>
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        ans.verdict === 'correct'
                          ? 'bg-emerald-100 text-emerald-700'
                          : ans.verdict === 'partial'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {ans.verdict}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Editable Storage Location */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={storageVal}
                onChange={(e) =>
                  setStorageDrafts((prev) => ({ ...prev, [found.id]: e.target.value }))
                }
                aria-label="Editable storage location"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => updateStorageLocation(found.id, storageVal)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Spot</span>
              </button>
            </div>
          </div>
        </div>

        {/* Fraud Flags Detail (if any) */}
        {c.fraudFlags.length > 0 && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <p className="font-bold">Advisory Fraud Flags (never auto-rejected):</p>
            <ul className="mt-1 list-disc pl-4">
              {c.fraudFlags.map((flag) => (
                <li key={flag.ruleId}>
                  [{flag.severity.toUpperCase()}] {flag.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Admin Actions */}
        {c.status === 'Pending Review' && (
          <div className="space-y-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => approveClaim(c.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Approve Handover</span>
              </button>

              <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[220px]">
                <input
                  type="text"
                  value={rejectReasonByCase[c.id] ?? ''}
                  onChange={(e) =>
                    setRejectReasonByCase((prev) => ({ ...prev, [c.id]: e.target.value }))
                  }
                  placeholder="Rejection reason..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-rose-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    rejectClaim(
                      c.id,
                      rejectReasonByCase[c.id]?.trim() || 'Ownership verification did not match.'
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={infoNoteByCase[c.id] ?? ''}
                onChange={(e) =>
                  setInfoNoteByCase((prev) => ({ ...prev, [c.id]: e.target.value }))
                }
                placeholder="Ask claimant for more info (simulated message)..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const note =
                    infoNoteByCase[c.id]?.trim() ||
                    'Please share one more distinguishing detail about the contents.';
                  requestMoreInfo(c.id, note);
                  setInfoNoteByCase((prev) => ({ ...prev, [c.id]: '' }));
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Request More Info</span>
              </button>
            </div>
          </div>
        )}

        {c.status === 'Approved' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="text-xs font-medium text-emerald-700">
              QR token issued! Owner can view QR on Handover page; Staff can verify it there.
            </span>
            <button
              type="button"
              onClick={() => {
                setRole('student');
                setCurrentPage('handover');
              }}
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              View as Student (QR)
            </button>
          </div>
        )}

        {/* Audit Log */}
        <div className="border-t border-slate-100 pt-2">
          <button
            type="button"
            onClick={() => {
              if (!isAuditOpen) recordCaseViewed(c.id);
              setExpandedAudit((prev) => ({ ...prev, [c.id]: !isAuditOpen }));
            }}
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            {isAuditOpen ? 'Hide Audit Log' : `View Audit Log (${c.auditLog.length} entries)`}
          </button>

          {isAuditOpen && (
            <ul className="mt-2 space-y-1 rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-slate-200">
              {c.auditLog.map((entry) => (
                <li key={entry.id}>
                  <span className="text-slate-400">
                    [{new Date(entry.timestamp).toLocaleTimeString()}]
                  </span>{' '}
                  <span className="text-emerald-400">
                    {entry.actorRole}:{entry.actorName}
                  </span>{' '}
                  — <strong>{entry.action}</strong> ({entry.details})
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header + Run Expiry Check */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Admin Review Dashboard</h1>
          <p className="text-xs text-slate-500">
            Inspect verification scores, fraud rules, storage locations, and audit logs.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunExpiry}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
        >
          <Clock className="h-4 w-4 text-indigo-600" />
          <span>Run expiry check</span>
        </button>
      </div>

      {expiryBanner && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-medium text-indigo-800">
          {expiryBanner}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(['Pending Review', 'Approved', 'Returned', 'Archived'] as AdminTab[]).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab} ({tabCounts[tab]})
            </button>
          );
        })}
      </div>

      {/* Case Cards */}
      <div className="space-y-4">
        {filteredClaims.length === 0 && (activeTab !== 'Archived' || archivedInventory.length === 0) ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No cases in <strong>{activeTab}</strong> yet.
          </div>
        ) : (
          filteredClaims.map(renderCaseCard)
        )}

        {activeTab === 'Archived' && archivedInventory.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Archive className="h-4 w-4 text-slate-600" />
              <span>Archived Unclaimed Inventory (&gt;30 days)</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {archivedInventory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <img
                    src={item.photoDataUrl}
                    alt={item.title}
                    className="h-12 w-14 rounded-lg object-cover"
                  />
                  <div>
                    <p className="font-bold text-slate-900">{item.title}</p>
                    <p className="text-slate-500">
                      Found: {new Date(item.timeFound).toLocaleDateString()} • {item.storageLocation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

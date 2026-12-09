import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  MapPin,
  PackagePlus,
  Play,
  QrCode,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { getLostReportStatus, useLostLinkStore } from '../lib/store';
import type { CaseStatus, LostReport } from '../lib/types';

const STATUS_BADGE_CLASSES: Record<CaseStatus, string> = {
  Reported: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Matched: 'bg-amber-50 text-amber-800 border-amber-200',
  Claimed: 'bg-sky-50 text-sky-700 border-sky-200',
  Verifying: 'bg-sky-50 text-sky-700 border-sky-200',
  'Pending Review': 'bg-purple-50 text-purple-700 border-purple-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Returned: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Archived: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const HomePage: React.FC = () => {
  const {
    state,
    setCurrentPage,
    setRole,
    runDemo,
    resetAllDemoData,
    findMatchesForReport,
  } = useLostLinkStore();

  const [selectedReport, setSelectedReport] = useState<LostReport | null>(null);

  const handleStartLost = () => {
    setRole('student');
    setCurrentPage('report-lost');
  };

  const handleStartFound = () => {
    setRole('staff');
    setCurrentPage('report-found');
  };

  const handleFindMatchesFromCard = (report: LostReport) => {
    setSelectedReport(null);
    findMatchesForReport(report.id);
    setCurrentPage('matches');
  };

  // Newest reports first
  const sortedLostReports = [...state.lostReports].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-6 text-white shadow-md sm:p-8">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Campus Hackathon Demo • Works Offline (No API Key Required)</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
            Return lost campus items in under 60 seconds.
          </h1>
          <p className="text-sm leading-relaxed text-indigo-100 sm:text-base">
            Upload a photo, get explainable AI matches, verify ownership with non-hinting questions,
            approve via Admin review, and complete handover with a single-use HMAC-SHA256 QR pass.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={handleStartLost}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              <Search className="h-4 w-4" />
              <span>I Lost Something</span>
            </button>

            <button
              type="button"
              onClick={handleStartFound}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500/40 px-5 py-3.5 text-sm font-bold text-white ring-1 ring-white/30 transition hover:bg-indigo-500/60"
            >
              <PackagePlus className="h-4 w-4" />
              <span>I Found Something</span>
            </button>

            <button
              type="button"
              onClick={runDemo}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-emerald-300"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Run Demo</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Live Demo Stats */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Found Inventory</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {state.foundItems.filter((i) => !i.archived).length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Lost Reports</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{state.lostReports.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Active Claims</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{state.claims.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Returned Items</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {state.claims.filter((c) => c.status === 'Returned').length}
          </p>
        </div>
      </section>

      {/* Recently Reported Lost Items */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recently Reported Lost Items</h2>
            <p className="text-xs text-slate-500">
              Live campus feed of student-reported lost belongings (newest first).
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartLost}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Report Lost Item</span>
          </button>
        </div>

        {sortedLostReports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
            <Camera className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              No lost items reported yet. Be the first to report a lost item!
            </p>
            <button
              type="button"
              onClick={handleStartLost}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              <Search className="h-3.5 w-3.5" />
              <span>I Lost Something</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortedLostReports.map((report) => {
              const status = getLostReportStatus(report, state.claims, state.foundItems);
              const badgeClass =
                STATUS_BADGE_CLASSES[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';

              return (
                <article
                  key={report.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow"
                >
                  <div className="relative h-44 w-full bg-slate-100">
                    <img
                      src={report.photoDataUrl}
                      alt={report.title}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute right-2.5 top-2.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-sm ${badgeClass}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 line-clamp-1">
                          {report.title}
                        </h3>
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {report.category}
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                        {report.description}
                      </p>

                      <div className="space-y-1 pt-1 text-[11px] text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                          <span>Location: {report.zone}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                          <span>Date lost: {new Date(report.timeLost).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(report)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFindMatchesFromCard(report)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Matches</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 6-Step Flow Overview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">60-Second End-to-End Flow</h2>
            <p className="text-xs text-slate-500">
              Click <strong>Run Demo</strong> above to seed 12 campus items + the prepared Black Wallet case.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAllDemoData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset State</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: <Camera className="h-4 w-4 text-indigo-600" />,
              step: '1. Photo Upload (EXIF Stripped)',
              desc: 'Report lost or found items. GPS & camera EXIF metadata are stripped automatically.',
            },
            {
              icon: <Sparkles className="h-4 w-4 text-indigo-600" />,
              step: '2. AI Match Suggestions',
              desc: 'MatchAgent filters by category & 7-day window, returning top 3 explainable matches >40%.',
            },
            {
              icon: <CheckCircle2 className="h-4 w-4 text-indigo-600" />,
              step: '3. Ownership Questions',
              desc: 'VerificationAgent asks 2–3 non-hinting questions from hidden clues; answers stay hidden.',
            },
            {
              icon: <ShieldAlert className="h-4 w-4 text-indigo-600" />,
              step: '4. Admin Review & Fraud Check',
              desc: '5 deterministic fraud rules flag anomalies without auto-rejecting. Admin approves or rejects.',
            },
            {
              icon: <Bell className="h-4 w-4 text-indigo-600" />,
              step: '5. Simulated Notifications',
              desc: 'In-app Email & SMS inbox updates owner, finder staff, and admin on every transition.',
            },
            {
              icon: <QrCode className="h-4 w-4 text-indigo-600" />,
              step: '6. Single-Use QR Handover',
              desc: 'Owner gets a 15-min HMAC-SHA256 QR token. Staff scans or pastes it; reuse is blocked.',
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5"
            >
              <div className="flex items-center gap-2 font-semibold text-slate-900 text-sm">
                {card.icon}
                <span>{card.step}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Public Found Inventory (Campus Zones only — never exposes exact storage spots or hidden details) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Found Inventory (Campus Zones)</h2>
            <p className="text-xs text-slate-500">
              Items turned in across campus. Hidden verification details and exact storage desks stay private.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartFound}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
          >
            <PackagePlus className="h-3.5 w-3.5" />
            <span>Log Found Item</span>
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {state.foundItems
            .filter((item) => !item.archived)
            .map((item) => (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="h-36 w-full bg-slate-100">
                  <img
                    src={item.photoDataUrl}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900 line-clamp-1">
                        {item.title}
                      </h3>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-2">{item.description}</p>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px] text-slate-500">
                    <span>Zone: {item.zone}</span>
                    <span>{new Date(item.timeFound).toLocaleDateString()}</span>
                  </div>
                </div>
              </article>
            ))}
        </div>
      </section>

      {/* Public View Details Modal (never exposes privateUniqueMark) */}
      {selectedReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-60 w-full bg-slate-100">
              <img
                src={selectedReport.photoDataUrl}
                alt={selectedReport.title}
                className="h-full w-full object-contain bg-slate-100"
              />
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                aria-label="Close details"
                className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-slate-700 shadow hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {selectedReport.category}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    STATUS_BADGE_CLASSES[
                      getLostReportStatus(selectedReport, state.claims, state.foundItems)
                    ]
                  }`}
                >
                  {getLostReportStatus(selectedReport, state.claims, state.foundItems)}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedReport.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {selectedReport.description}
                </p>
              </div>

              <div className="grid gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-indigo-600" />
                  <span>
                    <strong>Location:</strong> {selectedReport.zone}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  <span>
                    <strong>Date lost:</strong> {new Date(selectedReport.timeLost).toLocaleString()}
                  </span>
                </div>
                <div>
                  <strong>Reported by:</strong> {selectedReport.reporterName}
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleFindMatchesFromCard(selectedReport)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Find AI Matches</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

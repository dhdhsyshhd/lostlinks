import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { StatusTimeline } from '../components/StatusTimeline';
import { useLostLinkStore } from '../lib/store';

export const VerificationPage: React.FC = () => {
  const {
    state,
    setCurrentPage,
    setRole,
    getQuestionsForFoundItem,
    submitVerificationClaim,
  } = useLostLinkStore();

  const foundItem = state.foundItems.find(
    (f) => f.id === state.activeFoundItemIdForClaim
  );

  // Only public non-hinting question text & ID are retrieved — expected answers never enter this view
  const questions = useMemo(
    () => (foundItem ? getQuestionsForFoundItem(foundItem.id) : []),
    [foundItem, getQuestionsForFoundItem]
  );

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittedClaimId, setSubmittedClaimId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!foundItem) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Select a Candidate to Claim</h2>
        <p className="mt-1 text-sm text-slate-600">
          Pick a matched item from the Matches page first to begin ownership verification.
        </p>
        <button
          type="button"
          onClick={() => setCurrentPage('matches')}
          className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to Matches
        </button>
      </div>
    );
  }

  if (submittedClaimId) {
    const claim = state.claims.find((c) => c.id === submittedClaimId);
    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Submitted for review.</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your ownership responses have been securely scored and sent to Campus Lost &amp; Found
            Admin for final review. You will receive an in-app notification once reviewed.
          </p>
        </div>

        {claim && (
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-left">
            <p className="mb-1 text-xs font-semibold text-slate-500">Case Status Timeline</p>
            <StatusTimeline status={claim.status} />
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setRole('admin');
              setCurrentPage('admin');
            }}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Switch to Admin Review
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage('notifications')}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            View Notifications
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const missing = questions.some((q) => !(answers[q.id] ?? '').trim());
    if (missing) {
      setError('Please answer all ownership verification questions before submitting.');
      return;
    }

    setError(null);
    const created = submitVerificationClaim(
      foundItem.id,
      questions.map((q) => ({
        questionId: q.id,
        studentAnswer: answers[q.id] ?? '',
      }))
    );

    if (created) {
      setSubmittedClaimId(created.id);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
          <img
            src={foundItem.photoDataUrl}
            alt={foundItem.title}
            className="h-16 w-20 rounded-xl border border-slate-200 object-cover bg-slate-50"
          />
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              <ShieldCheck className="h-3 w-3" />
              Ownership Verification
            </span>
            <h1 className="mt-1 text-lg font-bold text-slate-900">{foundItem.title}</h1>
            <p className="text-xs text-slate-500">Zone: {foundItem.zone}</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
            <Lock className="h-3.5 w-3.5 text-indigo-600" />
            <span>Blind Verification Rules</span>
          </div>
          <p className="mt-1">
            Answer each question based on non-visible item details. Never enter full ID numbers,
            card numbers, passwords, or government identifiers. Pass/fail results are withheld until
            Admin review.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {questions.map((q, idx) => (
            <div key={q.id} className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                Question {idx + 1}: {q.question}
              </label>
              <input
                type="text"
                required
                value={answers[q.id] ?? ''}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                }
                placeholder="Type your answer..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          ))}

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Submit Verification for Admin Review
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage('matches')}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

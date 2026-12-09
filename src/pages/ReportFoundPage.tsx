import React, { useState } from 'react';
import { CheckCircle2, Lock, Plus, Trash2 } from 'lucide-react';
import { PhotoUploadField } from '../components/PhotoUploadField';
import { useLostLinkStore } from '../lib/store';
import type { CampusZone, HeldAtDesk, HiddenDetail, ItemCategory } from '../lib/types';
import { analyzeItemVision } from '../lib/vision';
import { CAMPUS_ZONES, HELD_AT_DESKS, ITEM_CATEGORIES } from '../lib/zones';

function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface DraftClue {
  fact: string;
  question: string;
  expectedKeywordsRaw: string;
  promptType: HiddenDetail['promptType'];
}

export const ReportFoundPage: React.FC = () => {
  const { state, setRole, submitFoundItem, setCurrentPage } = useLostLinkStore();

  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [exifStripped, setExifStripped] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Water Bottle');
  const [timeFound, setTimeFound] = useState(() =>
    toLocalDateTimeInput(new Date().toISOString())
  );
  const [zone, setZone] = useState<CampusZone>('Library');
  const [heldAt, setHeldAt] = useState<HeldAtDesk>('Security Desk');
  const [storageLocation, setStorageLocation] = useState('Security Desk — Shelf C1');

  const [clues, setClues] = useState<DraftClue[]>([
    {
      fact: '',
      question: '',
      expectedKeywordsRaw: '',
      promptType: 'contents',
    },
    {
      fact: '',
      question: '',
      expectedKeywordsRaw: '',
      promptType: 'inside_mark',
    },
  ]);

  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const addClue = () => {
    if (clues.length >= 3) return;
    setClues((prev) => [
      ...prev,
      { fact: '', question: '', expectedKeywordsRaw: '', promptType: 'condition' },
    ]);
  };

  const removeClue = (index: number) => {
    if (clues.length <= 2) return;
    setClues((prev) => prev.filter((_, i) => i !== index));
  };

  const updateClue = (index: number, patch: Partial<DraftClue>) => {
    setClues((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(null);

    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }

    const validClues = clues.filter(
      (c) => c.fact.trim() && c.question.trim() && c.expectedKeywordsRaw.trim()
    );
    if (validClues.length < 2) {
      setError('Please provide at least 2 hidden verification details (up to 3) not visible in the photo.');
      return;
    }

    setSubmitting(true);
    try {
      const visionOut = await analyzeItemVision({
        photoDataUrl,
        title,
        description,
        category,
      });

      const hiddenDetails: HiddenDetail[] = validClues.map((c, idx) => ({
        id: `hd-${Date.now()}-${idx}`,
        fact: c.fact.trim(),
        question: c.question.trim(),
        promptType: c.promptType,
        expectedKeywords: c.expectedKeywordsRaw
          .split(',')
          .map((w) => w.trim().toLowerCase())
          .filter(Boolean),
      }));

      const fallbackSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f1f5f9"/><text x="160" y="115" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a" text-anchor="middle">${title.trim().slice(0, 26)}</text><text x="160" y="138" font-family="sans-serif" font-size="11" fill="#475569" text-anchor="middle">${category} • ${zone}</text></svg>`
      )}`;

      const created = submitFoundItem({
        photoDataUrl: photoDataUrl || fallbackSvg,
        exifStripped,
        title: title.trim(),
        description: description.trim(),
        category,
        timeFound: new Date(timeFound).toISOString(),
        zone,
        heldAt,
        storageLocation: storageLocation.trim() || heldAt,
        hiddenDetails,
        privacyRedacted: category === 'ID Card',
        vision: visionOut.vision,
      });

      setSavedBanner(`Logged "${created.title}" at ${created.heldAt} with ${created.hiddenDetails.length} hidden clues.`);
      setTitle('');
      setDescription('');
      setPhotoDataUrl('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {state.currentRole === 'student' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <span>
            Found item intake is a <strong>Staff</strong> screen. Switch to Staff to log as Marcus Chen.
          </span>
          <button
            type="button"
            onClick={() => setRole('staff')}
            className="rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
          >
            Switch to Staff
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h1 className="text-xl font-bold text-slate-900">Report Found Item (Staff Intake)</h1>
          <p className="mt-1 text-xs text-slate-500">
            Hidden verification details and exact storage spots stay strictly hidden from claimants.
          </p>
        </div>

        {savedBanner && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{savedBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setCurrentPage('matches')}
              className="font-semibold text-emerald-700 underline"
            >
              View Matches
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <PhotoUploadField
            photoDataUrl={photoDataUrl}
            exifStripped={exifStripped}
            isIdCard={category === 'ID Card'}
            onProcessingChange={setPhotoProcessing}
            onChange={(url, stripped) => {
              setPhotoDataUrl(url);
              setExifStripped(stripped);
            }}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-800">Item Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Black USB-C charger"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-800">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800">Public Description</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Visible appearance only. Do not include hidden verification clues here."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-800">Zone Found</label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as CampusZone)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {CAMPUS_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-800">Held At (Desk)</label>
              <select
                value={heldAt}
                onChange={(e) => {
                  const desk = e.target.value as HeldAtDesk;
                  setHeldAt(desk);
                  setStorageLocation(`${desk} — Bin 1`);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {HELD_AT_DESKS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-800">Time Found</label>
              <input
                type="datetime-local"
                required
                value={timeFound}
                onChange={(e) => setTimeFound(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-800">
              Exact Storage Location <span className="text-xs font-normal text-slate-500">(Staff/Admin only)</span>
            </label>
            <input
              type="text"
              value={storageLocation}
              onChange={(e) => setStorageLocation(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Required 2-3 Hidden Details */}
          <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Lock className="h-4 w-4 text-indigo-600" />
                <span>Hidden Verification Details (Required: 2–3)</span>
              </div>
              {clues.length < 3 && (
                <button
                  type="button"
                  onClick={addClue}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Detail</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-600">
              Details NOT visible in the photo (contents, inside marks, condition). Write non-hinting questions for claimants.
            </p>

            {clues.map((clue, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Hidden Detail #{idx + 1}</span>
                  {clues.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeClue(idx)}
                      className="text-rose-600 hover:text-rose-700"
                      aria-label="Remove detail"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={clue.fact}
                  onChange={(e) => updateClue(idx, { fact: e.target.value })}
                  placeholder="Staff-only fact (e.g. Yellow sticker inside cap)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={clue.question}
                  onChange={(e) => updateClue(idx, { question: e.target.value })}
                  placeholder="Non-hinting question (e.g. Is there anything inside the cap? Describe it.)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={clue.expectedKeywordsRaw}
                  onChange={(e) => updateClue(idx, { expectedKeywordsRaw: e.target.value })}
                  placeholder="Comma-separated answer keywords (e.g. yellow, sticker)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ))}
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting || photoProcessing}
            className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {photoProcessing
              ? 'Processing photo...'
              : submitting
                ? 'Logging Found Item...'
                : 'Save Found Item'}
          </button>
        </form>
      </div>
    </div>
  );
};

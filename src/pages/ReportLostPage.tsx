import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Search, Sparkles } from 'lucide-react';
import { PhotoUploadField } from '../components/PhotoUploadField';
import { createPreparedDemoLostReport } from '../data/seedData';
import { useLostLinkStore } from '../lib/store';
import type { CampusZone, ItemCategory } from '../lib/types';
import { analyzeItemVision } from '../lib/vision';
import { CAMPUS_ZONES, ITEM_CATEGORIES } from '../lib/zones';

function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function makeNeutralLostSvg(title: string, category: string, zone: string): string {
  const safeTitle = title.replace(/[<>&"']/g, '').slice(0, 28) || 'Lost Item';
  const safeSub = `${category} • ${zone}`.replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">
    <rect width="320" height="240" fill="#f1f5f9"/>
    <rect x="115" y="65" width="90" height="80" rx="16" fill="#e0e7ff" stroke="#6366f1" stroke-width="3"/>
    <circle cx="160" cy="105" r="18" fill="#6366f1" opacity="0.2"/>
    <text x="160" y="180" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#0f172a" text-anchor="middle">${safeTitle}</text>
    <text x="160" y="200" font-family="system-ui, sans-serif" font-size="11" fill="#475569" text-anchor="middle">${safeSub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const ReportLostPage: React.FC = () => {
  const { state, setRole, submitLostReport } = useLostLinkStore();

  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [exifStripped, setExifStripped] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Wallet');
  const [timeLost, setTimeLost] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() - 4 * 3600 * 1000).toISOString())
  );
  const [zone, setZone] = useState<CampusZone>('Library');
  const [privateUniqueMark, setPrivateUniqueMark] = useState('');
  const [isDemoPrefilled, setIsDemoPrefilled] = useState(false);
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPreparedDemoFields = () => {
    const demo = createPreparedDemoLostReport(Date.now());
    setPhotoDataUrl(demo.photoDataUrl);
    setExifStripped(true);
    setTitle(demo.title);
    setDescription(demo.description);
    setCategory(demo.category);
    setTimeLost(toLocalDateTimeInput(demo.timeLost));
    setZone(demo.zone);
    setPrivateUniqueMark(demo.privateUniqueMark ?? '');
    setIsDemoPrefilled(true);
    setError(null);
  };

  useEffect(() => {
    if (state.demoPrefillTrigger > 0) {
      loadPreparedDemoFields();
    }
  }, [state.demoPrefillTrigger]);

  const handleSubmitWithRedirect = async (redirectTo: 'home' | 'matches') => {
    if (!title.trim() || !description.trim()) {
      setError('Please enter an item name and description.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const visionResult = await analyzeItemVision({
        photoDataUrl,
        title,
        description,
        category,
      });

      const demo = createPreparedDemoLostReport(Date.now());
      const resolvedPhoto =
        photoDataUrl ||
        (isDemoPrefilled
          ? demo.photoDataUrl
          : makeNeutralLostSvg(title.trim(), category, zone));

      submitLostReport(
        {
          photoDataUrl: resolvedPhoto,
          exifStripped,
          title: title.trim(),
          description: description.trim(),
          category,
          timeLost: new Date(timeLost).toISOString(),
          zone,
          privateUniqueMark: privateUniqueMark.trim() || undefined,
          vision: visionResult.vision,
          // Keep createdAt 15 mins earlier when using the prepared demo so FraudAgent <5m rule doesn't false-positive
          createdAtOverride: isDemoPrefilled
            ? new Date(Date.now() - 15 * 60 * 1000).toISOString()
            : undefined,
          isDemoPrepared: isDemoPrefilled,
        },
        { redirectTo }
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSubmitWithRedirect('home');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {state.currentRole !== 'student' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <span>
            You are viewing as <strong>{state.currentRole}</strong>. Switch to Student to submit as Maya Patel.
          </span>
          <button
            type="button"
            onClick={() => setRole('student')}
            className="rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
          >
            Switch to Student
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Report Lost Item</h1>
            <p className="mt-1 text-xs text-slate-500">
              Submit your lost item to publish it on the Home feed and check AI matches.
            </p>
          </div>
          <button
            type="button"
            onClick={loadPreparedDemoFields}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Prefill Demo Wallet</span>
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4">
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
              <label className="mb-1 block text-sm font-medium text-slate-800">Item Name</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDemoPrefilled(false);
                }}
                placeholder="e.g. Black leather wallet, iPhone, backpack"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-800">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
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
            <label className="mb-1 block text-sm font-medium text-slate-800">Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setIsDemoPrefilled(false);
              }}
              placeholder="Color, brand, visible stickers or scuffs (avoid private serials or ID numbers)..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-800">Location (Campus Zone)</label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as CampusZone)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {CAMPUS_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-800">Date Lost</label>
              <input
                type="datetime-local"
                required
                value={timeLost}
                onChange={(e) => setTimeLost(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          {/* Private Unique Mark */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label className="flex items-center gap-1.5 text-sm font-medium text-slate-800">
              <Lock className="h-4 w-4 text-slate-600" />
              <span>Optional Private &ldquo;Unique Mark&rdquo;</span>
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              For example a scratch, hidden sticker, or last 4 digits of a serial. Never shown publicly—visible only to Staff/Admin during verification.
            </p>
            <input
              type="text"
              value={privateUniqueMark}
              onChange={(e) => setPrivateUniqueMark(e.target.value)}
              placeholder="e.g. Embossed initials M.P. inside inner fold"
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              disabled={submitting || photoProcessing}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {photoProcessing ? 'Processing photo...' : submitting ? 'Submitting...' : 'Submit'}
              </span>
            </button>

            <button
              type="button"
              disabled={submitting || photoProcessing}
              onClick={() => void handleSubmitWithRedirect('matches')}
              className="flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3.5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              <span>Submit &amp; Find Matches</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { CheckCircle2, QrCode, ScanLine, XCircle } from 'lucide-react';
import { QrCodeDisplay } from '../components/QrCodeDisplay';
import { StatusTimeline } from '../components/StatusTimeline';
import { useLostLinkStore } from '../lib/store';

export const HandoverPage: React.FC = () => {
  const { state, setRole, verifyAndCompleteHandover } = useLostLinkStore();
  const [pastedToken, setPastedToken] = useState('');
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const approvedClaims = state.claims.filter((c) => c.status === 'Approved');
  const returnedClaims = state.claims.filter((c) => c.status === 'Returned');

  const handleStaffVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedToken.trim()) {
      setScanResult({ ok: false, message: 'Please paste a signed QR token first.' });
      return;
    }

    setVerifying(true);
    try {
      const result = await verifyAndCompleteHandover(pastedToken.trim());
      if (result.ok) {
        setScanResult({
          ok: true,
          message: `Handover complete for "${result.itemTitle}"! Status moved to Returned and single-use code retired.`,
        });
      } else {
        setScanResult({ ok: false, message: result.reason });
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Student / Owner QR Pass View */}
      {state.currentRole === 'student' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Your Handover QR Pass</h1>
              <p className="text-xs text-slate-500">
                Present this QR code (or copy the token) to Campus Desk Staff within 15 minutes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRole('staff')}
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Switch to Staff to Scan/Paste →
            </button>
          </div>

          {approvedClaims.length === 0 && returnedClaims.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No approved handover QR passes yet. Once Admin approves your claim, your QR code
              appears here.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {approvedClaims.map((claim) => {
                const found = state.foundItems.find((f) => f.id === claim.foundItemId);
                return (
                  <div
                    key={claim.id}
                    className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        Approved for Pickup
                      </span>
                      <h2 className="mt-1.5 text-base font-bold text-slate-900">
                        {found?.title ?? 'Approved Item'}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Pickup Desk: {found?.heldAt ?? 'Campus Desk'}
                      </p>
                    </div>
                    <StatusTimeline status={claim.status} />
                    {claim.qrToken && <QrCodeDisplay token={claim.qrToken} />}
                  </div>
                );
              })}

              {returnedClaims.map((claim) => {
                const found = state.foundItems.find((f) => f.id === claim.foundItemId);
                return (
                  <div
                    key={claim.id}
                    className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5"
                  >
                    <div className="flex items-center gap-2 text-emerald-800">
                      <CheckCircle2 className="h-5 w-5" />
                      <h3 className="font-bold">{found?.title ?? 'Returned Item'}</h3>
                    </div>
                    <StatusTimeline status={claim.status} />
                    <p className="text-xs text-emerald-700">
                      Item handed over and marked Returned.
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Staff / Admin Scan or Paste Screen */}
      {state.currentRole !== 'student' && (
        <section className="mx-auto max-w-2xl space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ScanLine className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Staff Handover — Scan or Paste Code
                </h1>
                <p className="text-xs text-slate-500">
                  Paste the owner&apos;s signed HMAC-SHA256 QR token to validate and complete pickup.
                </p>
              </div>
            </div>

            <form onSubmit={handleStaffVerify} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-800">
                  Paste QR Token
                </label>
                <textarea
                  rows={4}
                  value={pastedToken}
                  onChange={(e) => setPastedToken(e.target.value)}
                  placeholder="Paste LL1.<payload>.<signature> token here..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <button
                type="submit"
                disabled={verifying}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                <QrCode className="h-4 w-4" />
                <span>{verifying ? 'Verifying Signature...' : 'Verify & Complete Handover'}</span>
              </button>
            </form>

            {scanResult && (
              <div
                className={`mt-4 flex items-start gap-2.5 rounded-xl border p-4 text-xs font-medium ${
                  scanResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {scanResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{scanResult.message}</span>
              </div>
            )}
          </div>

          {/* Case Timelines */}
          {state.claims.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Active Handover Cases</h2>
              {state.claims.map((c) => {
                const found = state.foundItems.find((f) => f.id === c.foundItemId);
                return (
                  <div
                    key={c.id}
                    className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900">{found?.title ?? c.id}</span>
                      <span className="font-medium text-slate-600">
                        Storage: {found?.storageLocation ?? found?.heldAt}
                      </span>
                    </div>
                    <StatusTimeline status={c.status} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

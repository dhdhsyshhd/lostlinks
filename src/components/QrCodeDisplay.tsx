import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Clock, Copy } from 'lucide-react';
import type { SignedQrToken } from '../lib/types';

export const QrCodeDisplay: React.FC<{ token: SignedQrToken }> = ({ token }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.floor((token.payload.expiresAt - Date.now()) / 1000))
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(token.serialized, {
      width: 220,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [token.serialized]);

  useEffect(() => {
    const tick = () => {
      setSecondsLeft(Math.max(0, Math.floor((token.payload.expiresAt - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [token.payload.expiresAt]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedCountdown = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(token.serialized);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
      {qrDataUrl ? (
        <img
          src={qrDataUrl}
          alt="Signed Handover QR Code"
          className="h-48 w-48 rounded-xl border border-slate-200 p-1"
        />
      ) : (
        <div className="flex h-48 w-48 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-500">
          Generating QR...
        </div>
      )}

      <div
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
          secondsLeft > 0
            ? 'bg-emerald-50 text-emerald-700'
            : 'bg-rose-50 text-rose-700'
        }`}
      >
        <Clock className="h-3.5 w-3.5" />
        <span>
          {secondsLeft > 0
            ? `Expires in ${formattedCountdown}`
            : 'QR Token Expired'}
        </span>
      </div>

      <div className="w-full space-y-1.5">
        <div className="flex items-center justify-between text-xs font-medium text-slate-600">
          <span>Signed Token (HMAC-SHA256)</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy code'}</span>
          </button>
        </div>
        <textarea
          readOnly
          value={token.serialized}
          rows={3}
          onClick={(e) => e.currentTarget.select()}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] text-slate-700 focus:outline-none"
        />
      </div>
    </div>
  );
};

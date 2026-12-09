import React, { useState } from 'react';
import { Camera, ShieldCheck, Upload } from 'lucide-react';
import { stripExifAndPrepareImage } from '../lib/exif';

interface PhotoUploadFieldProps {
  photoDataUrl: string;
  exifStripped: boolean;
  isIdCard?: boolean;
  onChange: (dataUrl: string, exifStripped: boolean) => void;
  onProcessingChange?: (processing: boolean) => void;
}

export const PhotoUploadField: React.FC<PhotoUploadFieldProps> = ({
  photoDataUrl,
  exifStripped,
  isIdCard = false,
  onChange,
  onProcessingChange,
}) => {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setProcessing(true);
    onProcessingChange?.(true);
    try {
      const cleaned = await stripExifAndPrepareImage(file, {
        blurForIdPrivacy: isIdCard,
      });
      onChange(cleaned.dataUrl, cleaned.exifStripped);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image');
    } finally {
      setProcessing(false);
      onProcessingChange?.(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-800">
        Item Photo <span className="text-xs font-normal text-slate-500">(EXIF &amp; GPS automatically stripped)</span>
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/60 px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100/70">
          <Camera className="h-4 w-4" />
          <span>{processing ? 'Stripping EXIF...' : 'Take Photo / Upload'}</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {photoDataUrl && (
          <div className="flex items-center gap-3">
            <img
              src={photoDataUrl}
              alt="Item preview"
              className="h-20 w-24 rounded-xl border border-slate-200 object-cover bg-white"
            />
            <div className="space-y-1 text-xs">
              {exifStripped && (
                <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>EXIF &amp; GPS stripped</span>
                </div>
              )}
              {isIdCard && (
                <p className="text-[11px] text-amber-700">
                  ID Card privacy mode: sensitive regions blurred on upload.
                </p>
              )}
            </div>
          </div>
        )}

        {!photoDataUrl && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Upload className="h-3.5 w-3.5" />
            <span>Supports mobile camera capture or desktop upload</span>
          </div>
        )}
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
};

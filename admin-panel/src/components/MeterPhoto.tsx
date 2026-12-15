// Km-meter photo a driver uploaded with a daily entry: a small thumbnail that opens full size.
import React, { useEffect, useState } from 'react';
import { Camera, ImageOff, X } from 'lucide-react';
import { meterPhotoUrl } from '../lib/firebase';

export const MeterPhoto: React.FC<{ path: string; caption: string; size?: 'sm' | 'md' }> = ({ path, caption, size = 'sm' }) => {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let live = true;
    setUrl('');
    setFailed(false);
    if (!path) {
      setFailed(true);
      return;
    }
    meterPhotoUrl(path)
      .then((u) => live && setUrl(u))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const box = size === 'md' ? 'h-14 w-14' : 'h-11 w-11';

  if (failed)
    return (
      <span
        className={`${box} flex shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400`}
        title="Meter photo not available"
      >
        <ImageOff className="h-4 w-4" />
      </span>
    );

  return (
    <>
      <button
        type="button"
        onClick={() => url && setOpen(true)}
        className={`${box} relative shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#168D45]`}
        aria-label={`Meter photo: ${caption}`}
        title="Open meter photo"
      >
        {url ? (
          <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <Camera className="absolute inset-0 m-auto h-4 w-4 animate-pulse text-slate-400" />
        )}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-slate-950/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Meter photo"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <button
            onClick={() => setOpen(false)}
            className="absolute right-3 top-3 rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="h-6 w-6" />
          </button>
          <img src={url} alt={`Meter photo: ${caption}`} className="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl" />
          <p className="mt-3 text-center text-sm font-medium text-white">{caption}</p>
        </div>
      )}
    </>
  );
};

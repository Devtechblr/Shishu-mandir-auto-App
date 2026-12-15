import React from 'react';
import { X, FileText, ShieldCheck, Calendar, FileCheck2 } from 'lucide-react';
import { DriverDocument } from '../types';
import { StatusBadge } from './StatusBadge';

interface DocumentPreviewModalProps {
  doc: DriverDocument | null;
  driverName: string;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  doc,
  driverName,
  onClose,
}) => {
  if (!doc) return null;

  const isImage =
    Boolean(doc.fileDataUrl) &&
    (doc.fileDataUrl!.startsWith('data:image/') ||
      doc.fileType?.startsWith('image/') ||
      /\.(png|jpe?g|gif|webp|svg)$/i.test(doc.fileName));

  const isPdf =
    Boolean(doc.fileDataUrl) &&
    (doc.fileDataUrl!.startsWith('data:application/pdf') ||
      doc.fileType === 'application/pdf' ||
      /\.pdf$/i.test(doc.fileName));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{doc.name}</h3>
              <p className="text-xs text-slate-500">Driver: {driverName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {/* Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                <span className="text-slate-500">File:</span>{' '}
                <strong className="font-mono text-slate-900">{doc.fileName}</strong>
              </span>
              <span>
                <span className="text-slate-500">Size:</span>{' '}
                <strong className="text-slate-900">{doc.fileSize || '1.1 MB'}</strong>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {doc.uploadedAt}
              </span>
            </div>
            <StatusBadge status={doc.verificationStatus} />
          </div>

          {/* Actual Uploaded Image or PDF Preview */}
          {isImage && doc.fileDataUrl ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-center">
              <img
                src={doc.fileDataUrl}
                alt={doc.fileName}
                className="max-h-[420px] w-auto max-w-full rounded-lg object-contain shadow-xs"
              />
            </div>
          ) : isPdf && doc.fileDataUrl ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
              <iframe
                src={doc.fileDataUrl}
                title={doc.fileName}
                className="h-[420px] w-full bg-white"
              />
            </div>
          ) : (
            /* Fallback Simulated Document Card for initial dummy records */
            <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-6">
              <div className="mx-auto max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {doc.previewType === 'aadhaar'
                        ? 'UIDAI Aadhaar Document'
                        : doc.previewType === 'licence'
                        ? 'Karnataka Transport DL'
                        : doc.previewType === 'rc'
                        ? 'Vehicle RC Certificate'
                        : 'Verified Driver Portrait'}
                    </span>
                  </div>
                  <StatusBadge status={doc.verificationStatus} />
                </div>

                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Holder Name</span>
                    <span className="font-semibold text-slate-900">{driverName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Document File</span>
                    <span className="font-mono text-slate-800">{doc.fileName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">File Size</span>
                    <span className="text-slate-800">{doc.fileSize || '1.1 MB'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Uploaded On</span>
                    <span className="inline-flex items-center gap-1 text-slate-800">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      {doc.uploadedAt}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800">
                  <FileCheck2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Sample record preview (upload a real image/PDF to view it directly).</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};

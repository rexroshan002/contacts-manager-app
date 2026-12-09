import React, { useEffect, useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import type { QrPayloadResult, QrShareMode } from '../utils/qrPayload';
import { QrCodeGraphic } from './QrCodeGraphic';

interface QrShareModalProps {
  open: boolean;
  onClose: () => void;
  payload: QrPayloadResult | null;
  canToggleMode?: boolean;
  mode?: QrShareMode;
  onModeChange?: (mode: QrShareMode) => void;
}

export const QrShareModal: React.FC<QrShareModalProps> = ({
  open,
  onClose,
  payload,
  canToggleMode = false,
  mode = 'link',
  onModeChange,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !payload) return null;

  async function handleCopy() {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-share-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-xl">
        <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="qr-share-modal-title" className="text-lg font-bold text-slate-900 truncate">
              {payload.title}
            </h2>
            {payload.subtitle && (
              <p className="font-mono text-xs text-blue-700 mt-0.5 truncate">{payload.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR code dialog"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center space-y-5">
          {canToggleMode && onModeChange && (
            <div
              role="tablist"
              aria-label="QR code format"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'link'}
                onClick={() => onModeChange('link')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'link'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                @username Link
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'vcard'}
                onClick={() => onModeChange('vcard')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'vcard'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                vCard Contact
              </button>
            </div>
          )}

          <QrCodeGraphic
            value={payload.content}
            label={payload.title}
            filename={payload.filename}
            size={210}
          />

          <p className="text-xs text-slate-500 text-center max-w-xs leading-relaxed">
            {payload.caption}
          </p>

          <div className="w-full pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-slate-600 truncate">
              {payload.content.startsWith('BEGIN:VCARD') ? 'RFC 6350 vCard payload' : payload.content}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

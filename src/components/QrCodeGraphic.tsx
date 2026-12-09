import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface QrCodeGraphicProps {
  value: string;
  label: string;
  filename: string;
  size?: number;
  compact?: boolean;
}

export const QrCodeGraphic: React.FC<QrCodeGraphicProps> = ({
  value,
  label,
  filename,
  size = 200,
  compact = false,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);

    QRCode.toDataURL(value, {
      width: Math.max(size * 2, 400),
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError('Could not generate QR code.');
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  function handleDownload() {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className={`flex flex-col items-center ${compact ? 'gap-3' : 'gap-4'}`}>
      <div
        className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-center"
        style={{ width: size + 24, height: size + 24 }}
      >
        {error ? (
          <p className="text-xs text-red-600 text-center px-2">{error}</p>
        ) : dataUrl ? (
          <img
            src={dataUrl}
            alt={`QR code for ${label}`}
            width={size}
            height={size}
            className="block rounded-sm"
            style={{ imageRendering: 'pixelated' }}
          />
        ) : (
          <div
            className="bg-slate-100 animate-pulse rounded"
            style={{ width: size, height: size }}
            aria-label="Generating QR code"
          />
        )}
      </div>

      <button
        type="button"
        onClick={handleDownload}
        disabled={!dataUrl}
        className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Download QR (.png)</span>
      </button>
    </div>
  );
};

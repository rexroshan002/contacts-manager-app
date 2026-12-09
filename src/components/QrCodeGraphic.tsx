import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Download } from 'lucide-react';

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
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    let active = true;
    setError(null);

    QRCode.toDataURL(value, {
      width: Math.max(size * 2, 400),
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#111111',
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
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 1800);
  }

  return (
    <div className={`flex flex-col items-center ${compact ? 'gap-3' : 'gap-4'}`}>
      <div
        className="bg-white border border-stone-200 rounded-xl p-3 flex items-center justify-center transition-shadow duration-150 hover:shadow-[0_4px_16px_rgba(17,17,17,0.08)]"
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
            className="block rounded-sm animate-view-in"
            style={{ imageRendering: 'pixelated' }}
          />
        ) : (
          <div
            className="bg-stone-100 animate-pulse rounded"
            style={{ width: size, height: size }}
            aria-label="Generating QR code"
          />
        )}
      </div>

      <button
        type="button"
        onClick={handleDownload}
        disabled={!dataUrl}
        className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-200 hover:bg-stone-50 hover:border-stone-300 active:scale-[0.98] disabled:opacity-50 rounded-lg transition-[transform,background-color,border-color] duration-150 whitespace-nowrap cursor-pointer"
      >
        {downloaded ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-600 animate-check-pop" aria-hidden="true" />
            <span className="text-emerald-700">Downloaded PNG</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download QR (.png)</span>
          </>
        )}
      </button>
    </div>
  );
};

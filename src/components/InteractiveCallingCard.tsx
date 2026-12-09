import React, { useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  Phone,
  Globe,
  MapPin,
  QrCode,
  CreditCard,
  ExternalLink,
} from 'lucide-react';
import type { PublicProfile } from '../types/contacts';
import { buildHandleShareUrl, getAppBaseUrl, getInitials } from '../utils/vcard';
import { QrCodeGraphic } from './QrCodeGraphic';

interface InteractiveCallingCardProps {
  profile: PublicProfile;
  caption?: string;
  initialFace?: 'front' | 'qr';
  showPermalink?: boolean;
}

export const InteractiveCallingCard: React.FC<InteractiveCallingCardProps> = ({
  profile,
  caption,
  initialFace = 'front',
  showPermalink = false,
}) => {
  const [face, setFace] = useState<'front' | 'qr'>(initialFace);
  const [copied, setCopied] = useState(false);

  const appBaseUrl = getAppBaseUrl();
  const shareUrl = appBaseUrl
    ? buildHandleShareUrl(profile.username, appBaseUrl)
    : `./?u=${profile.username}`;
  const shortShareLabel = shareUrl.replace(/^https?:\/\//, '');

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      data-testid="interactive-calling-card"
      className="bg-stone-950 text-stone-100 border border-stone-800 rounded-2xl p-6 sm:p-7 flex flex-col justify-between min-h-[324px] shadow-[0_14px_36px_rgba(17,17,17,0.12)] transition-shadow duration-200"
    >
      {/* Top bar: concise label + Front / QR flip control */}
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] tracking-wide text-stone-400 whitespace-nowrap">
          {caption || (profile.isDiscoverable ? 'Public Card' : 'Direct Link')}
        </span>

        <div
          role="tablist"
          aria-label="Calling card side"
          className="inline-flex items-center gap-0.5 p-0.5 bg-stone-900 border border-stone-800 rounded-lg shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={face === 'front'}
            onClick={() => setFace('front')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              face === 'front'
                ? 'bg-stone-100 text-stone-950'
                : 'text-stone-400 hover:text-stone-100'
            }`}
          >
            <CreditCard className="w-3 h-3" aria-hidden="true" />
            <span>Card</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={face === 'qr'}
            onClick={() => setFace('qr')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              face === 'qr'
                ? 'bg-stone-100 text-stone-950'
                : 'text-stone-400 hover:text-stone-100'
            }`}
          >
            <QrCode className="w-3 h-3" aria-hidden="true" />
            <span>QR Pass</span>
          </button>
        </div>
      </div>

      {/* Card Body */}
      {face === 'front' ? (
        <div key="front" className="py-5 flex-1 flex flex-col justify-center animate-view-in">
          <div>
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-stone-100 text-stone-950 font-bold text-base flex items-center justify-center shrink-0">
                {getInitials(profile.displayName)}
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold tracking-[0.01em] text-white truncate">
                  {profile.displayName}
                </p>
                <p className="font-mono text-xs text-blue-400 truncate mt-0.5">
                  @{profile.username}
                </p>
              </div>
            </div>

            {profile.headline && (
              <p className="mt-3.5 text-sm text-stone-300 leading-snug line-clamp-2">
                {profile.headline}
              </p>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-stone-800/90 space-y-2 text-xs text-stone-300">
            {profile.publicPhone && (
              <div className="flex items-center gap-2.5 truncate">
                <Phone className="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                <span className="font-mono tabular-nums truncate">{profile.publicPhone}</span>
              </div>
            )}
            {profile.publicEmail && (
              <div className="flex items-center gap-2.5 truncate">
                <Mail className="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                <span className="truncate">{profile.publicEmail}</span>
              </div>
            )}
            {profile.website && (
              <div className="flex items-center gap-2.5 truncate">
                <Globe className="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                <span className="text-blue-400 truncate">
                  {profile.website.replace(/^https?:\/\//, '')}
                </span>
              </div>
            )}
            {profile.location && (
              <div className="flex items-center gap-2.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                <span className="truncate">{profile.location}</span>
              </div>
            )}
            {!profile.publicPhone &&
              !profile.publicEmail &&
              !profile.website &&
              !profile.location && (
                <p className="text-stone-500">
                  Add a phone, email, website, or city to display on your card.
                </p>
              )}
          </div>
        </div>
      ) : (
        <div key="qr" className="py-4 flex-1 flex flex-col items-center justify-center animate-view-in">
          <QrCodeGraphic
            value={shareUrl}
            label={`@${profile.username}`}
            filename={`${profile.username}-link-qr.png`}
            size={152}
            compact
          />
          <p className="mt-2 font-mono text-[11px] text-stone-400 truncate max-w-full">
            Scan to open @{profile.username}
          </p>
        </div>
      )}

      {/* Card Footer: Permanent link + Copy */}
      <div className="pt-3.5 border-t border-stone-800/90 flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] text-stone-400 truncate" title={shareUrl}>
          {shortShareLabel}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          {showPermalink && (
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open @${profile.username} permalink`}
              title="Open public permalink"
              className="p-1.5 text-stone-400 hover:text-white rounded-md transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-stone-200 bg-stone-900 hover:bg-stone-800 border border-stone-800 active:scale-[0.98] rounded-md transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400 animate-check-pop" aria-hidden="true" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span>Copy link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

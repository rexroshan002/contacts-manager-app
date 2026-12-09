import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  UserPlus,
  Mail,
  Phone,
  Globe,
  MapPin,
  Link2,
  QrCode,
} from 'lucide-react';
import type { PublicProfile } from '../types/contacts';
import {
  buildHandleShareUrl,
  buildProfileVCard,
  downloadVCard,
  getInitials,
} from '../utils/vcard';
import { buildProfileQrPayload, type QrShareMode } from '../utils/qrPayload';
import { QrCodeGraphic } from './QrCodeGraphic';

interface ProfileDetailModalProps {
  profile: PublicProfile | null;
  initialView?: 'details' | 'qr';
  onClose: () => void;
  onSaveToVault: (profile: PublicProfile) => Promise<void>;
  isAlreadySaved: boolean;
}

export const ProfileDetailModal: React.FC<ProfileDetailModalProps> = ({
  profile,
  initialView = 'details',
  onClose,
  onSaveToVault,
  isAlreadySaved,
}) => {
  const [modalView, setModalView] = useState<'details' | 'qr'>(initialView);
  const [qrMode, setQrMode] = useState<QrShareMode>('link');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setModalView(initialView);
    setQrMode('link');
  }, [profile, initialView]);

  useEffect(() => {
    if (!profile) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profile, onClose]);

  if (!profile) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = origin
    ? buildHandleShareUrl(profile.username, origin)
    : `/?u=${profile.username}`;
  const qrPayload = buildProfileQrPayload(profile, qrMode, origin || 'https://contacts.app');

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setCopiedField(null);
    }
  }

  async function handleSave() {
    if (!profile) return;
    setSaving(true);
    try {
      await onSaveToVault(profile);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl max-h-[92vh] flex flex-col">
        <div className="p-6 sm:px-8 sm:pt-7 sm:pb-5 border-b border-slate-100 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-14 h-14 rounded-xl bg-slate-900 text-white font-semibold text-lg flex items-center justify-center shrink-0">
                {getInitials(profile.displayName)}
              </div>
              <div className="min-w-0">
                <h2
                  id="profile-modal-title"
                  className="text-xl font-bold text-slate-900 truncate"
                >
                  {profile.displayName}
                </h2>
                <p className="font-mono text-sm text-blue-700 mt-0.5 truncate">
                  @{profile.username}
                </p>
                {profile.headline && (
                  <p className="text-sm text-slate-600 mt-1">{profile.headline}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close contact card"
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Contact card view"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modalView === 'details'}
              onClick={() => setModalView('details')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                modalView === 'details'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Contact Details
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modalView === 'qr'}
              onClick={() => setModalView('qr')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                modalView === 'qr'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share QR Code</span>
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {modalView === 'qr' ? (
            <div className="flex flex-col items-center space-y-5">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setQrMode('link')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    qrMode === 'link'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Permanent Link (?u=@{profile.username})
                </button>
                <button
                  type="button"
                  onClick={() => setQrMode('vcard')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    qrMode === 'vcard'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Direct vCard
                </button>
              </div>

              <QrCodeGraphic
                value={qrPayload.content}
                label={`@${profile.username}`}
                filename={qrPayload.filename}
                size={210}
              />

              <p className="text-xs text-slate-500 text-center max-w-xs leading-relaxed">
                {qrPayload.caption}
              </p>

              <div className="w-full pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="font-mono text-xs text-slate-600 truncate">
                  {qrMode === 'link' ? shareUrl : `vCard · ${profile.displayName}`}
                </span>
                <button
                  type="button"
                  onClick={() => copyText('qr-link', shareUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedField === 'qr-link' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copied Link</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <>
              {profile.isSample && (
                <p className="text-xs text-slate-500">
                  Example profile · Claim your own real permanent @username in My Handle
                </p>
              )}

              {profile.bio && (
                <p className="text-sm text-slate-700 leading-relaxed">{profile.bio}</p>
              )}

              <dl className="divide-y divide-slate-100 border-t border-b border-slate-100">
                {profile.publicEmail && (
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="flex items-center gap-2.5 text-sm text-slate-500 shrink-0">
                      <Mail className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <span>Email</span>
                    </dt>
                    <dd className="flex items-center gap-2 min-w-0">
                      <a
                        href={`mailto:${profile.publicEmail}`}
                        className="text-sm font-medium text-slate-900 hover:text-blue-700 truncate"
                      >
                        {profile.publicEmail}
                      </a>
                      <button
                        type="button"
                        onClick={() => copyText('email', profile.publicEmail)}
                        aria-label="Copy email address"
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
                      >
                        {copiedField === 'email' ? (
                          <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </dd>
                  </div>
                )}

                {profile.publicPhone && (
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="flex items-center gap-2.5 text-sm text-slate-500 shrink-0">
                      <Phone className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <span>Phone</span>
                    </dt>
                    <dd className="flex items-center gap-2 min-w-0">
                      <a
                        href={`tel:${profile.publicPhone}`}
                        className="font-mono text-sm font-medium text-slate-900 hover:text-blue-700 tabular-nums truncate"
                      >
                        {profile.publicPhone}
                      </a>
                      <button
                        type="button"
                        onClick={() => copyText('phone', profile.publicPhone)}
                        aria-label="Copy phone number"
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
                      >
                        {copiedField === 'phone' ? (
                          <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </dd>
                  </div>
                )}

                {profile.website && (
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="flex items-center gap-2.5 text-sm text-slate-500 shrink-0">
                      <Globe className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <span>Website</span>
                    </dt>
                    <dd className="min-w-0">
                      <a
                        href={profile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-blue-700 hover:underline truncate block"
                      >
                        {profile.website.replace(/^https?:\/\//, '')}
                      </a>
                    </dd>
                  </div>
                )}

                {profile.location && (
                  <div className="py-3 flex items-center justify-between gap-4">
                    <dt className="flex items-center gap-2.5 text-sm text-slate-500 shrink-0">
                      <MapPin className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <span>Location</span>
                    </dt>
                    <dd className="text-sm font-medium text-slate-900 truncate">
                      {profile.location}
                    </dd>
                  </div>
                )}

                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="flex items-center gap-2.5 text-sm text-slate-500 shrink-0">
                    <Link2 className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    <span>Permanent link</span>
                  </dt>
                  <dd className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs text-slate-600 truncate">
                      ?u={profile.username}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('link', shareUrl)}
                      aria-label="Copy permanent handle link"
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded cursor-pointer shrink-0"
                    >
                      {copiedField === 'link' ? (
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
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadVCard(
                      `${profile.username}.vcf`,
                      buildProfileVCard(profile, origin)
                    )
                  }
                  className="w-full sm:w-auto h-11 sm:h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download vCard</span>
                </button>

                <button
                  type="button"
                  disabled={saving || isAlreadySaved}
                  onClick={handleSave}
                  className="w-full sm:w-auto h-11 sm:h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-emerald-700 disabled:opacity-90 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAlreadySaved ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Saved in Vault</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" aria-hidden="true" />
                      <span>{saving ? 'Saving...' : 'Save to My Vault'}</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

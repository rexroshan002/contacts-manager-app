import React, { useState, useEffect } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Phone,
  Globe,
  MapPin,
  Search,
  Trash2,
} from 'lucide-react';
import type { PublicProfile, PublicProfileInput } from '../types/contacts';
import {
  SCHEMA_LIMITS,
  normalizeUsername,
  validatePublicProfileInput,
  validateUsername,
} from '../utils/validation';
import {
  buildHandleShareUrl,
  buildProfileVCard,
  downloadVCard,
  getInitials,
} from '../utils/vcard';
import { checkUsernameAvailability } from '../firebase/service';
import { extractReadableError } from '../firebase/errors';
import { QrCodeGraphic } from './QrCodeGraphic';

interface MyHandleViewProps {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  myProfile: PublicProfile | null;
  suggestedHandle: string;
  onClaimProfile: (handle: string, input: PublicProfileInput) => Promise<void>;
  onUpdateProfile: (handle: string, input: PublicProfileInput) => Promise<void>;
  onReleaseProfile: (handle: string) => Promise<void>;
}

export const MyHandleView: React.FC<MyHandleViewProps> = ({
  user,
  authReady,
  authBusy,
  onSignIn,
  myProfile,
  suggestedHandle,
  onClaimProfile,
  onUpdateProfile,
  onReleaseProfile,
}) => {
  const [handleInput, setHandleInput] = useState(suggestedHandle || '');
  const [availabilityState, setAvailabilityState] = useState<{
    status: 'idle' | 'checking' | 'available' | 'taken' | 'invalid';
    handle: string;
    message: string;
  }>({ status: 'idle', handle: '', message: '' });

  const [displayName, setDisplayName] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [publicEmail, setPublicEmail] = useState('');
  const [publicPhone, setPublicPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [location, setLocation] = useState('');
  const [isDiscoverable, setIsDiscoverable] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [releasing, setReleasing] = useState(false);

  useEffect(() => {
    if (suggestedHandle && !myProfile) {
      setHandleInput(suggestedHandle);
    }
  }, [suggestedHandle, myProfile]);

  useEffect(() => {
    if (myProfile) {
      setDisplayName(myProfile.displayName);
      setHeadline(myProfile.headline);
      setBio(myProfile.bio);
      setPublicEmail(myProfile.publicEmail);
      setPublicPhone(myProfile.publicPhone);
      setWebsite(myProfile.website);
      setLocation(myProfile.location);
      setIsDiscoverable(myProfile.isDiscoverable);
    } else if (user) {
      setDisplayName((prev) => prev || user.displayName || '');
      setPublicEmail((prev) => prev || user.email || '');
    }
  }, [myProfile, user]);

  async function handleCheckAvailability(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const check = validateUsername(handleInput);
    if (!check.valid) {
      setAvailabilityState({
        status: 'invalid',
        handle: check.normalized,
        message: check.error || 'Invalid username format.',
      });
      return;
    }

    setAvailabilityState({
      status: 'checking',
      handle: check.normalized,
      message: 'Checking registry...',
    });

    try {
      const result = await checkUsernameAvailability(check.normalized);
      if (result.available) {
        setAvailabilityState({
          status: 'available',
          handle: result.normalized,
          message: `@${result.normalized} is available to claim permanently.`,
        });
      } else {
        setAvailabilityState({
          status: 'taken',
          handle: result.normalized,
          message: result.error || `@${result.normalized} is already claimed.`,
        });
      }
    } catch (error) {
      setAvailabilityState({
        status: 'invalid',
        handle: check.normalized,
        message: extractReadableError(error, 'Could not verify username availability.'),
      });
    }
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const payload: PublicProfileInput = {
      displayName,
      headline,
      bio,
      publicEmail,
      publicPhone,
      website,
      location,
      isDiscoverable,
    };

    const validation = validatePublicProfileInput(payload);
    if (!validation.valid) {
      setFormError(validation.errors[0]);
      return;
    }

    if (!myProfile) {
      const handleCheck = validateUsername(handleInput);
      if (!handleCheck.valid) {
        setFormError(handleCheck.error || 'Choose a valid @username.');
        return;
      }

      setSubmitting(true);
      try {
        await onClaimProfile(handleCheck.normalized, validation.sanitized);
      } catch (error) {
        setFormError(extractReadableError(error, 'Could not claim username.'));
      } finally {
        setSubmitting(false);
      }
    } else {
      setSubmitting(true);
      try {
        await onUpdateProfile(myProfile.username, validation.sanitized);
      } catch (error) {
        setFormError(extractReadableError(error, 'Could not save profile changes.'));
      } finally {
        setSubmitting(false);
      }
    }
  }

  async function handleConfirmRelease() {
    if (!myProfile) return;
    setReleasing(true);
    setFormError(null);
    try {
      await onReleaseProfile(myProfile.username);
      setConfirmRelease(false);
      setHandleInput('');
      setAvailabilityState({ status: 'idle', handle: '', message: '' });
    } catch (error) {
      setFormError(extractReadableError(error, 'Could not release handle.'));
    } finally {
      setReleasing(false);
    }
  }

  const previewHandle = myProfile?.username || normalizeUsername(handleInput) || 'yourname';
  const shareUrl =
    typeof window !== 'undefined'
      ? buildHandleShareUrl(previewHandle, window.location.origin)
      : `/?u=${previewHandle}`;

  async function copyShareUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  const previewProfile: PublicProfile = {
    username: previewHandle,
    ownerId: user?.uid || 'preview',
    displayName: displayName.trim() || 'Your Name',
    headline: headline.trim(),
    bio: bio.trim(),
    publicEmail: publicEmail.trim(),
    publicPhone: publicPhone.trim(),
    website: website.trim(),
    location: location.trim(),
    isDiscoverable,
  };

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {myProfile ? `Manage @${myProfile.username}` : 'Claim your permanent @username'}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
          {myProfile
            ? 'Anyone can discover your contact card forever using your handle or permanent link. Edit your details below anytime.'
            : 'Reserve a unique lowercase handle so friends, clients, and collaborators can always find your latest contact details.'}
        </p>
      </div>

      {/* Availability Checker when handle is not yet claimed */}
      {!myProfile && (
        <section
          aria-labelledby="availability-heading"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
        >
          <h2 id="availability-heading" className="text-base font-semibold text-slate-900">
            1. Check handle availability
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            3–30 characters: lowercase letters, numbers, hyphens, or underscores.
          </p>

          <form
            onSubmit={handleCheckAvailability}
            className="mt-4 flex flex-col sm:flex-row gap-3 max-w-xl"
          >
            <div className="relative flex-1">
              <label htmlFor="claim-handle-input" className="sr-only">
                Desired username
              </label>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-medium text-slate-400"
              >
                @
              </span>
              <input
                id="claim-handle-input"
                type="text"
                value={handleInput}
                onChange={(e) => {
                  setHandleInput(e.target.value);
                  if (availabilityState.status !== 'idle') {
                    setAvailabilityState({ status: 'idle', handle: '', message: '' });
                  }
                }}
                maxLength={SCHEMA_LIMITS.usernameMax + 1}
                placeholder="alex_rivera"
                autoComplete="off"
                spellCheck={false}
                className="w-full h-11 pl-8 pr-4 font-mono text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <button
              type="submit"
              disabled={availabilityState.status === 'checking'}
              className="h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>
                {availabilityState.status === 'checking' ? 'Checking...' : 'Check Availability'}
              </span>
            </button>
          </form>

          {availabilityState.status !== 'idle' && (
            <p
              role="status"
              data-testid="availability-result"
              className={`mt-3 text-sm font-medium ${
                availabilityState.status === 'available'
                  ? 'text-emerald-700'
                  : availabilityState.status === 'checking'
                    ? 'text-slate-600'
                    : 'text-red-600'
              }`}
            >
              {availabilityState.message}
            </p>
          )}

          {authReady && !user && (
            <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3 flex-1">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Sign in with Google to reserve your handle permanently
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Free forever with zero subscriptions. Your Google login proves ownership so nobody else can edit your card, and generates a permanent scannable QR link.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authBusy}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {authBusy
                    ? 'Signing in...'
                    : availabilityState.status === 'available'
                      ? `Sign in to Claim @${availabilityState.handle}`
                      : 'Sign in with Google'}
                </button>
              </div>

              {validateUsername(handleInput).valid && (
                <div className="pt-4 md:pt-0 md:pl-6 border-t md:border-t-0 md:border-l border-slate-100 flex flex-col items-center shrink-0">
                  <QrCodeGraphic
                    value={shareUrl}
                    label={`@${previewHandle}`}
                    filename={`${previewHandle}-link-qr.png`}
                    size={132}
                    compact
                  />
                  <p className="mt-2 font-mono text-[11px] text-slate-500">
                    Preview QR · @{previewHandle}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Permanent Share Banner when claimed */}
      {myProfile && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Your permanent discovery link</p>
            <p className="mt-1 font-mono text-sm text-slate-900 truncate">{shareUrl}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={copyShareUrl}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Copied Link</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                downloadVCard(
                  `${myProfile.username}.vcf`,
                  buildProfileVCard(
                    myProfile,
                    typeof window !== 'undefined' ? window.location.origin : ''
                  )
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export vCard</span>
            </button>
          </div>
        </section>
      )}

      {/* Editor + Live Preview Grid (shown whenever signed in) */}
      {user && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveForm}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {myProfile ? 'Public Contact Card Details' : '2. Publish your Public Contact Card'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Only fields you enter here are public. Leave anything blank to keep it private.
              </p>
            </div>

            {formError && (
              <div role="alert" className="p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Display name *
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={SCHEMA_LIMITS.displayNameMin}
                  maxLength={SCHEMA_LIMITS.displayNameMax}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="profile-location" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Location
                </label>
                <input
                  id="profile-location"
                  type="text"
                  maxLength={SCHEMA_LIMITS.locationMax}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Seattle, WA"
                  className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-headline" className="block text-sm font-medium text-slate-700 mb-1.5">
                Headline / Role
              </label>
              <input
                id="profile-headline"
                type="text"
                maxLength={SCHEMA_LIMITS.headlineMax}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Product Designer · Open to collaborations"
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Public email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  maxLength={SCHEMA_LIMITS.emailMax}
                  value={publicEmail}
                  onChange={(e) => setPublicEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Public phone
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  maxLength={SCHEMA_LIMITS.phoneMax}
                  value={publicPhone}
                  onChange={(e) => setPublicPhone(e.target.value)}
                  placeholder="+1 (555) 019-2834"
                  className="w-full h-10 px-3 font-mono text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-website" className="block text-sm font-medium text-slate-700 mb-1.5">
                Website or portfolio
              </label>
              <input
                id="profile-website"
                type="text"
                maxLength={SCHEMA_LIMITS.websiteMax}
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="profile-bio" className="block text-sm font-medium text-slate-700 mb-1.5">
                Short bio or contact note
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={SCHEMA_LIMITS.bioMax}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell people the best way to reach you..."
                className="w-full p-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 resize-y"
              />
              <p className="mt-1 text-xs text-slate-400 tabular-nums text-right">
                {bio.length}/{SCHEMA_LIMITS.bioMax}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-start gap-3">
              <input
                id="profile-discoverable"
                type="checkbox"
                checked={isDiscoverable}
                onChange={(e) => setIsDiscoverable(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="profile-discoverable" className="text-sm text-slate-700 cursor-pointer">
                <span className="font-medium text-slate-900">List in Public Directory</span>
                <span className="block text-xs text-slate-500 mt-0.5">
                  When unchecked, your card is hidden from directory search and only reachable by people who know your exact @username.
                </span>
              </label>
            </div>

            <div className="pt-3 flex flex-wrap items-center justify-between gap-4">
              {myProfile ? (
                confirmRelease ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-700 font-medium">
                      Release @{myProfile.username}?
                    </span>
                    <button
                      type="button"
                      disabled={releasing}
                      onClick={handleConfirmRelease}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
                    >
                      {releasing ? 'Releasing...' : 'Confirm Release'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRelease(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRelease(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Release handle</span>
                  </button>
                )
              ) : (
                <span className="text-xs text-slate-500">
                  Handle is reserved atomically and free forever.
                </span>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {submitting
                  ? 'Saving...'
                  : myProfile
                    ? 'Save Changes'
                    : `Claim @${normalizeUsername(handleInput) || 'username'} & Publish`}
              </button>
            </div>
          </form>

          {/* Live Card Preview */}
          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Live Public Card Preview</h2>
              <span className="text-xs text-slate-500">
                {isDiscoverable ? 'Public directory' : 'Direct link only'}
              </span>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-slate-900 text-white font-semibold flex items-center justify-center shrink-0">
                  {getInitials(previewProfile.displayName)}
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-bold text-slate-900 truncate">
                    {previewProfile.displayName}
                  </p>
                  <p className="font-mono text-xs text-blue-700 truncate">
                    @{previewProfile.username}
                  </p>
                </div>
              </div>

              {previewProfile.headline && (
                <p className="mt-3 text-sm text-slate-700">{previewProfile.headline}</p>
              )}

              {previewProfile.bio && (
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {previewProfile.bio}
                </p>
              )}

              <div className="mt-5 pt-4 border-t border-slate-100 space-y-2.5 text-sm text-slate-700">
                {previewProfile.publicEmail && (
                  <div className="flex items-center gap-2.5 truncate">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">{previewProfile.publicEmail}</span>
                  </div>
                )}
                {previewProfile.publicPhone && (
                  <div className="flex items-center gap-2.5 truncate">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <span className="font-mono tabular-nums truncate">
                      {previewProfile.publicPhone}
                    </span>
                  </div>
                )}
                {previewProfile.website && (
                  <div className="flex items-center gap-2.5 truncate">
                    <Globe className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <span className="text-blue-700 truncate">
                      {previewProfile.website.replace(/^https?:\/\//, '')}
                    </span>
                  </div>
                )}
                {previewProfile.location && (
                  <div className="flex items-center gap-2.5 truncate">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">{previewProfile.location}</span>
                  </div>
                )}
                {!previewProfile.publicEmail &&
                  !previewProfile.publicPhone &&
                  !previewProfile.website &&
                  !previewProfile.location && (
                    <p className="text-xs text-slate-400">
                      Add an email, phone, website, or location to display on your card.
                    </p>
                  )}
              </div>

              <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col items-center text-center">
                <p className="text-xs font-medium text-slate-700 mb-3">
                  Scannable @{previewProfile.username} QR Code
                </p>
                <QrCodeGraphic
                  value={shareUrl}
                  label={`@${previewProfile.username}`}
                  filename={`${previewProfile.username}-link-qr.png`}
                  size={168}
                  compact
                />
                <p className="mt-2.5 text-xs text-slate-500 max-w-[240px] leading-relaxed">
                  Scan with any phone camera to open this permanent public contact card.
                </p>
              </div>

              {myProfile && (
                <div className="mt-5 pt-4 border-t border-slate-100 flex justify-center">
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline"
                  >
                    <span>Open public permalink</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

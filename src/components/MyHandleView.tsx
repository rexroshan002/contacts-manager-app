import React, { useState, useEffect } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  Search,
  Trash2,
} from 'lucide-react';
import type { PublicProfile, PublicProfileInput } from '../types/contacts';
import {
  SCHEMA_LIMITS,
  getHandleInlineHint,
  normalizeUsername,
  validatePublicProfileInput,
  validateUsername,
} from '../utils/validation';
import {
  buildHandleShareUrl,
  buildProfileVCard,
  downloadVCard,
  getAppBaseUrl,
} from '../utils/vcard';
import { checkUsernameAvailability } from '../firebase/service';
import { extractReadableError } from '../firebase/errors';
import { InteractiveCallingCard } from './InteractiveCallingCard';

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

  const normalizedDraft = normalizeUsername(handleInput);
  const previewHandle = myProfile?.username || normalizedDraft || 'yourname';
  const appBaseUrl = getAppBaseUrl();
  const shareUrl = appBaseUrl
    ? buildHandleShareUrl(previewHandle, appBaseUrl)
    : `./?u=${previewHandle}`;

  async function copyShareUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  const guessDisplayName = normalizedDraft
    ? normalizedDraft
        .split(/[-_]+/)
        .filter(Boolean)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(' ')
    : 'Your Name';

  const previewProfile: PublicProfile = {
    username: previewHandle,
    ownerId: user?.uid || 'preview',
    displayName: displayName.trim() || guessDisplayName,
    headline: headline.trim() || (user ? '' : 'Your permanent public contact card'),
    bio: bio.trim(),
    publicEmail: publicEmail.trim() || (user ? '' : `${previewHandle}@domain.com`),
    publicPhone: publicPhone.trim() || (user ? '' : '+1 (555) 010-2040'),
    website: website.trim(),
    location: location.trim() || (user ? '' : 'Ready to claim free forever'),
    isDiscoverable,
  };

  const handleHint = getHandleInlineHint(handleInput);

  return (
    <div className="space-y-8 animate-view-in">
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-950">
          {myProfile ? `Manage @${myProfile.username}` : 'Build & claim your @username card'}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-stone-600 leading-relaxed">
          {myProfile
            ? 'Anyone can discover your contact card forever using your handle or QR code. Edit your public details below anytime.'
            : 'Reserve a unique lowercase handle so friends, clients, and collaborators can always find your latest contact details.'}
        </p>
      </div>

      {/* Signed-out studio: Availability Checker + Live Obsidian Calling Card Preview */}
      {!myProfile && !user && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section
            aria-labelledby="availability-heading"
            className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8"
          >
            <h2 id="availability-heading" className="text-base font-semibold text-stone-950">
              1. Check handle availability
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              3–30 characters: lowercase letters, numbers, hyphens, or underscores.
            </p>

            <form
              onSubmit={handleCheckAvailability}
              className="mt-4 flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <label htmlFor="claim-handle-input" className="sr-only">
                  Desired username
                </label>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-medium text-stone-400"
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
                  className="w-full h-11 pl-8 pr-4 font-mono text-sm text-stone-950 bg-stone-50 border border-stone-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="submit"
                disabled={availabilityState.status === 'checking'}
                className="h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-stone-800 bg-stone-100 hover:bg-stone-200 active:scale-[0.98] disabled:opacity-60 rounded-lg transition-[transform,background-color] duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>
                  {availabilityState.status === 'checking' ? 'Checking...' : 'Check Availability'}
                </span>
              </button>
            </form>

            {availabilityState.status !== 'idle' ? (
              <p
                role="status"
                data-testid="availability-result"
                className={`mt-3 text-sm font-medium animate-view-in ${
                  availabilityState.status === 'available'
                    ? 'text-emerald-700'
                    : availabilityState.status === 'checking'
                      ? 'text-stone-600'
                      : 'text-red-600'
                }`}
              >
                {availabilityState.message}
              </p>
            ) : handleInput.trim().length > 0 ? (
              <p
                className={`mt-3 text-xs font-medium ${
                  handleHint.tone === 'valid'
                    ? 'text-emerald-700'
                    : handleHint.tone === 'warning'
                      ? 'text-amber-700'
                      : 'text-stone-500'
                }`}
              >
                {handleHint.text}
              </p>
            ) : null}

            {authReady && (
              <div className="mt-6 pt-6 border-t border-stone-100 space-y-3">
                <div>
                  <p className="text-sm font-medium text-stone-950">
                    2. Sign in with Google to lock your handle forever
                  </p>
                  <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                    Free forever with zero subscriptions. Your Google login proves ownership so nobody else can edit your card, and activates your live permanent link &amp; QR pass.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={authBusy}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-stone-950 hover:bg-stone-800 active:scale-[0.98] disabled:opacity-60 rounded-lg transition-[transform,background-color] duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {authBusy
                    ? 'Signing in...'
                    : availabilityState.status === 'available'
                      ? `Sign in to Claim @${availabilityState.handle}`
                      : 'Sign in with Google'}
                </button>
              </div>
            )}
          </section>

          <aside className="lg:col-span-5">
            <InteractiveCallingCard
              profile={previewProfile}
              caption="Live Preview"
            />
          </aside>
        </div>
      )}

      {/* Signed-in Availability Checker when handle is not yet claimed */}
      {!myProfile && user && (
        <section
          aria-labelledby="availability-heading"
          className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8"
        >
          <h2 id="availability-heading" className="text-base font-semibold text-stone-950">
            1. Check handle availability
          </h2>
          <p className="mt-1 text-sm text-stone-500">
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
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-medium text-stone-400"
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
                className="w-full h-11 pl-8 pr-4 font-mono text-sm text-stone-950 bg-stone-50 border border-stone-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <button
              type="submit"
              disabled={availabilityState.status === 'checking'}
              className="h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-stone-800 bg-stone-100 hover:bg-stone-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>
                {availabilityState.status === 'checking' ? 'Checking...' : 'Check Availability'}
              </span>
            </button>
          </form>

          {availabilityState.status !== 'idle' ? (
            <p
              role="status"
              data-testid="availability-result"
              className={`mt-3 text-sm font-medium animate-view-in ${
                availabilityState.status === 'available'
                  ? 'text-emerald-700'
                  : availabilityState.status === 'checking'
                    ? 'text-stone-600'
                    : 'text-red-600'
              }`}
            >
              {availabilityState.message}
            </p>
          ) : handleInput.trim().length > 0 ? (
            <p
              className={`mt-3 text-xs font-medium ${
                handleHint.tone === 'valid'
                  ? 'text-emerald-700'
                  : handleHint.tone === 'warning'
                    ? 'text-amber-700'
                    : 'text-stone-500'
              }`}
            >
              {handleHint.text}
            </p>
          ) : null}
        </section>
      )}

      {/* Permanent Share Banner when claimed */}
      {myProfile && (
        <section className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-stone-500">Your permanent discovery link</p>
            <p className="mt-1 font-mono text-sm text-stone-950 truncate">{shareUrl}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={copyShareUrl}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600 animate-check-pop" aria-hidden="true" />
                  <span className="text-emerald-700">Copied Link</span>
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
                  buildProfileVCard(myProfile, appBaseUrl)
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-200 hover:bg-stone-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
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
            className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="text-base font-semibold text-stone-950">
                {myProfile ? 'Public Contact Card Details' : '2. Publish your Public Contact Card'}
              </h2>
              <p className="mt-1 text-xs text-stone-500">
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
                <label htmlFor="profile-name" className="block text-sm font-medium text-stone-700 mb-1.5">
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
                  className="w-full h-10 px-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="profile-location" className="block text-sm font-medium text-stone-700 mb-1.5">
                  Location
                </label>
                <input
                  id="profile-location"
                  type="text"
                  maxLength={SCHEMA_LIMITS.locationMax}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Seattle, WA"
                  className="w-full h-10 px-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-headline" className="block text-sm font-medium text-stone-700 mb-1.5">
                Headline / Role
              </label>
              <input
                id="profile-headline"
                type="text"
                maxLength={SCHEMA_LIMITS.headlineMax}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Product Designer · Open to collaborations"
                className="w-full h-10 px-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium text-stone-700 mb-1.5">
                  Public email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  maxLength={SCHEMA_LIMITS.emailMax}
                  value={publicEmail}
                  onChange={(e) => setPublicEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full h-10 px-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-sm font-medium text-stone-700 mb-1.5">
                  Public phone
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  maxLength={SCHEMA_LIMITS.phoneMax}
                  value={publicPhone}
                  onChange={(e) => setPublicPhone(e.target.value)}
                  placeholder="+1 (555) 019-2834"
                  className="w-full h-10 px-3 font-mono text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-website" className="block text-sm font-medium text-stone-700 mb-1.5">
                Website or portfolio
              </label>
              <input
                id="profile-website"
                type="text"
                maxLength={SCHEMA_LIMITS.websiteMax}
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full h-10 px-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="profile-bio" className="block text-sm font-medium text-stone-700 mb-1.5">
                Short bio or contact note
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={SCHEMA_LIMITS.bioMax}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell people the best way to reach you..."
                className="w-full p-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 resize-y"
              />
              <p className="mt-1 text-xs text-stone-400 tabular-nums text-right">
                {bio.length}/{SCHEMA_LIMITS.bioMax}
              </p>
            </div>

            <div className="pt-2 border-t border-stone-100 flex items-start gap-3">
              <input
                id="profile-discoverable"
                type="checkbox"
                checked={isDiscoverable}
                onChange={(e) => setIsDiscoverable(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-stone-300 text-stone-950 focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="profile-discoverable" className="text-sm text-stone-700 cursor-pointer">
                <span className="font-medium text-stone-950">List in Public Directory</span>
                <span className="block text-xs text-stone-500 mt-0.5">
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
                      className="px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-950 cursor-pointer"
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
                <span className="text-xs text-stone-500">
                  Handle is reserved atomically and free forever.
                </span>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-medium text-white bg-stone-950 hover:bg-stone-800 active:scale-[0.98] disabled:opacity-60 rounded-lg transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
              >
                {submitting
                  ? 'Saving...'
                  : myProfile
                    ? 'Save Changes'
                    : `Claim @${normalizeUsername(handleInput) || 'username'} & Publish`}
              </button>
            </div>
          </form>

          {/* Live Interactive Obsidian Calling Card Preview */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <InteractiveCallingCard
              profile={previewProfile}
              showPermalink={Boolean(myProfile)}
            />
          </aside>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  ArrowRight,
  RefreshCw,
  MapPin,
  Mail,
  Phone,
  QrCode,
  X,
} from 'lucide-react';
import type { PublicProfile } from '../types/contacts';
import {
  EMERGENCY_NUMBERS,
  PUBLIC_NUMBERS,
  TELEPHONE_DIRECTORIES,
} from '../data/publicDirectories';
import {
  filterPublicProfiles,
  normalizePhoneKey,
  normalizeUsername,
  validateUsername,
} from '../utils/validation';
import { buildPhoneEntryQrPayload, type QrPayloadResult } from '../utils/qrPayload';
import { getInitials } from '../utils/vcard';
import { InteractiveCallingCard } from './InteractiveCallingCard';
import type { PublicDirectoryCategory } from './DirectoriesView';

interface DiscoverViewProps {
  profiles: PublicProfile[];
  hasLiveProfiles: boolean;
  loading: boolean;
  onRefresh: () => void;
  onLookupHandle: (handle: string) => Promise<void>;
  lookupBusy: boolean;
  lookupFeedback: { type: 'error' | 'info'; text: string } | null;
  onSelectProfile: (profile: PublicProfile, initialView?: 'details' | 'qr') => void;
  onGoClaimHandle: (suggestedHandle?: string) => void;
  onOpenDirectories: (category: PublicDirectoryCategory) => void;
  savedHandles: Set<string>;
  onOpenPhoneQr: (payload: QrPayloadResult) => void;
}

const FEATURED_EMERGENCY = [
  EMERGENCY_NUMBERS[0], // 911 US
  EMERGENCY_NUMBERS[3], // 999 UK
  EMERGENCY_NUMBERS[4], // 112 IN
];

const FEATURED_PUBLIC = [
  PUBLIC_NUMBERS[0], // 311 US
  PUBLIC_NUMBERS[1], // 211 US
  PUBLIC_NUMBERS[4], // 111 UK NHS
];

const FEATURED_TELEPHONE = [
  TELEPHONE_DIRECTORIES[0], // USA.gov
  TELEPHONE_DIRECTORIES[1], // USPS
  TELEPHONE_DIRECTORIES[5], // UIDAI 1947
];

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  profiles,
  hasLiveProfiles,
  loading,
  onRefresh,
  onLookupHandle,
  lookupBusy,
  lookupFeedback,
  onSelectProfile,
  onGoClaimHandle,
  onOpenDirectories,
  savedHandles,
  onOpenPhoneQr,
}) => {
  const [heroMode, setHeroMode] = useState<'try' | 'lookup'>('try');
  const [handleInput, setHandleInput] = useState('');
  const [lookupOpen, setLookupOpen] = useState(false);
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewedProfile, setPreviewedProfile] = useState<PublicProfile | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const lookupBoxRef = useRef<HTMLDivElement | null>(null);

  // Press '/' outside inputs to focus community handle search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (lookupBoxRef.current && !lookupBoxRef.current.contains(e.target as Node)) {
        setLookupOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const normalizedInput = normalizeUsername(handleInput);

  const instantHandleMatches = useMemo(() => {
    if (!normalizedInput) return [];
    return profiles
      .filter(
        (p) =>
          p.username.includes(normalizedInput) ||
          p.displayName.toLowerCase().includes(normalizedInput)
      )
      .slice(0, 4);
  }, [profiles, normalizedInput]);

  const filteredProfiles = useMemo(
    () => filterPublicProfiles(profiles, directoryQuery),
    [profiles, directoryQuery]
  );

  // Build live calling card shown in the Hero Stage
  const stageProfile: PublicProfile = useMemo(() => {
    if (heroMode === 'try' && normalizedInput) {
      const displayGuess = normalizedInput
        .split(/[-_]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      return {
        username: normalizedInput,
        ownerId: 'sandbox',
        displayName: displayGuess || 'Your Name',
        headline: 'Your permanent public contact card',
        bio: '',
        publicEmail: `${normalizedInput}@domain.com`,
        publicPhone: '+1 (555) 010-2040',
        website: '',
        location: 'Ready to claim free forever',
        isDiscoverable: true,
      };
    }

    if (previewedProfile) return previewedProfile;

    const richestProfile =
      profiles.find((p) => p.headline && p.publicPhone && p.publicEmail) || profiles[0];

    return (
      richestProfile || {
        username: 'yourname',
        ownerId: 'sandbox',
        displayName: 'Alex Rivera',
        headline: 'Staff Systems Designer · Open Hardware',
        bio: '',
        publicEmail: 'alex.rivera@example.com',
        publicPhone: '+1 (555) 019-2834',
        website: 'https://alexrivera.dev',
        location: 'Seattle, WA',
        isDiscoverable: true,
      }
    );
  }, [heroMode, normalizedInput, previewedProfile, profiles]);

  async function handleHeroSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLookupOpen(false);
    setLocalError(null);

    if (heroMode === 'try') {
      const check = validateUsername(handleInput);
      if (handleInput.trim() && !check.valid) {
        setLocalError(check.error || 'Choose 3–30 lowercase letters, numbers, hyphens, or underscores.');
        return;
      }
      onGoClaimHandle(check.valid ? check.normalized : undefined);
      return;
    }

    const check = validateUsername(handleInput);
    if (!check.valid) {
      setLocalError(check.error || 'Enter a valid @username to look up.');
      return;
    }
    await onLookupHandle(check.normalized);
  }

  return (
    <div className="space-y-12 animate-view-in">
      {/* 1. Interactive Identity Hero Stage */}
      <section aria-labelledby="discover-heading" className="pt-2 sm:pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-xs font-medium text-stone-500">
                Permanent @username cards · Scannable QR · Public directories · $0 forever
              </p>
              <h1
                id="discover-heading"
                className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-stone-950 leading-[1.08]"
              >
                One permanent @handle for every way to reach you.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
                Claim your handle once and share a live QR calling card that stays current whenever your number or email changes—plus instant access to emergency and public directories.
              </p>
            </div>

            {/* Interactive Try / Lookup Switch */}
            <div className="space-y-3 max-w-xl">
              <div
                role="tablist"
                aria-label="Hero action mode"
                className="inline-flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroMode === 'try'}
                  onClick={() => {
                    setHeroMode('try');
                    setLocalError(null);
                    setLookupOpen(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    heroMode === 'try'
                      ? 'bg-white text-stone-950 shadow-sm'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  Try your @handle
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroMode === 'lookup'}
                  onClick={() => {
                    setHeroMode('lookup');
                    setLocalError(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    heroMode === 'lookup'
                      ? 'bg-white text-stone-950 shadow-sm'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  Find someone&apos;s @handle
                </button>
              </div>

              <form onSubmit={handleHeroSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1" ref={lookupBoxRef}>
                  <label htmlFor="handle-lookup-input" className="sr-only">
                    {heroMode === 'try' ? 'Preview your desired @username' : 'Look up a unique @username'}
                  </label>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-medium text-stone-400"
                  >
                    @
                  </span>
                  <input
                    id="handle-lookup-input"
                    type="text"
                    value={handleInput}
                    onFocus={() => {
                      if (heroMode === 'lookup') setLookupOpen(true);
                    }}
                    onChange={(e) => {
                      setHandleInput(e.target.value);
                      if (heroMode === 'lookup') setLookupOpen(true);
                      if (localError) setLocalError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setLookupOpen(false);
                    }}
                    placeholder={
                      heroMode === 'try'
                        ? 'Type your name to preview live card...'
                        : 'Enter handle (e.g. alexrivera)'
                    }
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full h-12 pl-8 pr-9 font-mono text-sm text-stone-950 bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
                  />
                  {handleInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setHandleInput('');
                        setLocalError(null);
                        setLookupOpen(false);
                      }}
                      aria-label="Clear username input"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 rounded transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}

                  {heroMode === 'lookup' &&
                    lookupOpen &&
                    normalizedInput.length > 0 &&
                    instantHandleMatches.length > 0 && (
                      <div
                        role="listbox"
                        aria-label="Matching public handles"
                        className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-stone-200 rounded-xl shadow-lg py-1.5 animate-toast-in"
                      >
                        {instantHandleMatches.map((match) => (
                          <div
                            key={match.username}
                            className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-stone-50 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setHandleInput(match.username);
                                setLookupOpen(false);
                                setPreviewedProfile(match);
                                onSelectProfile(match, 'details');
                              }}
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <span className="w-7 h-7 rounded-md bg-stone-950 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                                {getInitials(match.displayName)}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-sm font-medium text-stone-950 truncate">
                                  {match.displayName}
                                </span>
                                <span className="block font-mono text-xs text-blue-700 truncate">
                                  @{match.username}
                                </span>
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setHandleInput(match.username);
                                setLookupOpen(false);
                                onSelectProfile(match, 'qr');
                              }}
                              aria-label={`Show QR code for @${match.username}`}
                              title="Show QR code"
                              className="p-1.5 text-stone-400 hover:text-stone-950 hover:bg-stone-100 rounded-md cursor-pointer shrink-0"
                            >
                              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                </div>

                <button
                  type="submit"
                  disabled={lookupBusy}
                  className="group h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-stone-950 hover:bg-stone-800 active:scale-[0.98] disabled:opacity-60 rounded-xl transition-[transform,background-color] duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    {heroMode === 'try'
                      ? normalizedInput
                        ? `Claim @${normalizedInput}`
                        : 'Claim Free Handle'
                      : lookupBusy
                        ? 'Looking up...'
                        : 'Look Up'}
                  </span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </form>

              {(localError || lookupFeedback) && (
                <div
                  role="status"
                  className={`text-sm flex flex-wrap items-center gap-x-3 gap-y-1 animate-view-in ${
                    localError || lookupFeedback?.type === 'error'
                      ? 'text-red-600'
                      : 'text-stone-700'
                  }`}
                >
                  <span>{localError || lookupFeedback?.text}</span>
                  {lookupFeedback?.type === 'info' && handleInput.trim() && (
                    <button
                      type="button"
                      onClick={() => onGoClaimHandle(normalizeUsername(handleInput))}
                      className="font-medium text-blue-700 hover:underline cursor-pointer"
                    >
                      Claim @{normalizeUsername(handleInput)} now
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-stone-500 pt-1">
                <span>Live preview:</span>
                {profiles.slice(0, 4).map((p, idx) => (
                  <React.Fragment key={p.username}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <button
                      type="button"
                      onClick={() => {
                        setHeroMode('lookup');
                        setHandleInput(p.username);
                        setPreviewedProfile(p);
                      }}
                      className={`font-mono transition-colors cursor-pointer hover:text-blue-700 hover:underline ${
                        stageProfile.username === p.username && heroMode === 'lookup'
                          ? 'text-blue-700 font-medium'
                          : 'text-stone-700'
                      }`}
                    >
                      @{p.username}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Interactive Flippable Calling Card */}
          <div className="lg:col-span-5">
            <InteractiveCallingCard
              profile={stageProfile}
              caption={heroMode === 'try' && normalizedInput ? 'Live Preview' : 'Interactive Card'}
            />
          </div>
        </div>
      </section>

      {/* 2. Default Public Directories Quick-Access Strip (Emergency, Public Helplines, Telephone Directories) */}
      <section aria-labelledby="public-dirs-strip-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="public-dirs-strip-heading" className="text-xl font-bold text-stone-950">
              Essential Public Directories
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Instant access to verified emergency lines, citizen helplines, and national switchboards—works even signed out.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenDirectories('all')}
            className="group inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <span>Open full directories</span>
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Column 1: Emergency Numbers */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-red-700">Emergency Numbers</h3>
                <span className="text-xs text-stone-400 tabular-nums">
                  {EMERGENCY_NUMBERS.length} lines
                </span>
              </div>
              <ul className="mt-4 divide-y divide-stone-100">
                {FEATURED_EMERGENCY.map((entry) => (
                  <li key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <a
                        href={`tel:${normalizePhoneKey(entry.number)}`}
                        className="font-mono text-base font-bold text-stone-950 hover:text-red-700 tabular-nums transition-colors"
                      >
                        {entry.number}
                      </a>
                      <p className="text-xs text-stone-500 truncate">
                        {entry.region} · {entry.service}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPhoneQr(
                          buildPhoneEntryQrPayload(
                            entry.service,
                            `${entry.regionLabel} · ${entry.category}`,
                            entry.number
                          )
                        )
                      }
                      aria-label={`Show QR code for ${entry.service}`}
                      title="Show dial QR code"
                      className="p-2 text-stone-400 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <QrCode className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onOpenDirectories('emergency')}
              className="group mt-3 pt-3 border-t border-stone-100 w-full flex items-center justify-between text-xs font-medium text-stone-700 hover:text-blue-700 transition-colors cursor-pointer"
            >
              <span>All {EMERGENCY_NUMBERS.length} emergency lines</span>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Column 2: Public Numbers */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-stone-950">Public Helplines</h3>
                <span className="text-xs text-stone-400 tabular-nums">
                  {PUBLIC_NUMBERS.length} services
                </span>
              </div>
              <ul className="mt-4 divide-y divide-stone-100">
                {FEATURED_PUBLIC.map((entry) => (
                  <li key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <a
                        href={`tel:${normalizePhoneKey(entry.number)}`}
                        className="font-mono text-base font-bold text-blue-700 hover:text-blue-800 tabular-nums transition-colors"
                      >
                        {entry.number}
                      </a>
                      <p className="text-xs text-stone-500 truncate">
                        {entry.region} · {entry.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPhoneQr(
                          buildPhoneEntryQrPayload(
                            entry.name,
                            `${entry.regionLabel} · ${entry.category}`,
                            entry.number
                          )
                        )
                      }
                      aria-label={`Show QR code for ${entry.name}`}
                      title="Show dial QR code"
                      className="p-2 text-stone-400 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <QrCode className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onOpenDirectories('public-numbers')}
              className="group mt-3 pt-3 border-t border-stone-100 w-full flex items-center justify-between text-xs font-medium text-stone-700 hover:text-blue-700 transition-colors cursor-pointer"
            >
              <span>All {PUBLIC_NUMBERS.length} public numbers</span>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Column 3: Telephone Directories */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-stone-950">Telephone Directories</h3>
                <span className="text-xs text-stone-400 tabular-nums">
                  {TELEPHONE_DIRECTORIES.length} listings
                </span>
              </div>
              <ul className="mt-4 divide-y divide-stone-100">
                {FEATURED_TELEPHONE.map((entry) => (
                  <li key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <a
                        href={`tel:${normalizePhoneKey(entry.number)}`}
                        className="font-mono text-sm font-bold text-stone-950 hover:text-blue-700 tabular-nums transition-colors"
                      >
                        {entry.number}
                      </a>
                      <p className="text-xs text-stone-500 truncate">
                        {entry.region} · {entry.organization}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPhoneQr(
                          buildPhoneEntryQrPayload(
                            entry.organization,
                            `${entry.department} · ${entry.regionLabel}`,
                            entry.number
                          )
                        )
                      }
                      aria-label={`Show QR code for ${entry.organization}`}
                      title="Show dial QR code"
                      className="p-2 text-stone-400 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <QrCode className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onOpenDirectories('telephone-directories')}
              className="group mt-3 pt-3 border-t border-stone-100 w-full flex items-center justify-between text-xs font-medium text-stone-700 hover:text-blue-700 transition-colors cursor-pointer"
            >
              <span>All {TELEPHONE_DIRECTORIES.length} directory switchboards</span>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Community @Username Directory */}
      <section aria-labelledby="directory-heading" className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 id="directory-heading" className="text-xl font-bold text-stone-950">
              Community @Username Directory
            </h2>
            <p className="mt-1 text-sm text-stone-500 tabular-nums">
              {filteredProfiles.length} public {filteredProfiles.length === 1 ? 'card' : 'cards'}{' '}
              {hasLiveProfiles ? '· Live directory' : '· Sample cards'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 md:w-72">
              <label htmlFor="directory-search" className="sr-only">
                Search @username directory
              </label>
              <Search
                className="pointer-events-none w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="directory-search"
                type="text"
                value={directoryQuery}
                onChange={(e) => setDirectoryQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && directoryQuery) setDirectoryQuery('');
                }}
                placeholder="Search people, roles, @handles..."
                className="w-full h-10 pl-9 pr-10 text-sm text-stone-950 bg-white border border-stone-200 hover:border-stone-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
              />
              {directoryQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setDirectoryQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear people search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none hidden sm:inline-flex items-center absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-stone-400"
                >
                  /
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh public directory"
              title="Refresh directory"
              className="h-10 px-3 inline-flex items-center gap-2 text-xs font-medium text-stone-600 bg-white border border-stone-200 hover:bg-stone-50 hover:text-stone-950 active:scale-[0.98] rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border border-stone-200 rounded-2xl p-6 animate-pulse space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-lg bg-stone-200" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-stone-200 rounded w-1/2" />
                    <div className="h-3 bg-stone-100 rounded w-1/3" />
                  </div>
                </div>
                <div className="h-3 bg-stone-100 rounded w-4/5" />
                <div className="h-3 bg-stone-100 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : filteredProfiles.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
            <p className="text-base font-medium text-stone-950">
              No @username profiles match &ldquo;{directoryQuery}&rdquo;
            </p>
            <p className="mt-1 text-sm text-stone-500">
              Try a different name or claim your own permanent @handle right now.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDirectoryQuery('')}
                className="px-4 py-2 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
              >
                Clear search
              </button>
              <button
                type="button"
                onClick={() => onGoClaimHandle()}
                className="px-4 py-2 text-sm font-medium text-white bg-stone-950 hover:bg-stone-800 rounded-lg transition-colors cursor-pointer"
              >
                Claim your @username
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="directory-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {filteredProfiles.map((profile) => {
              const isSaved = savedHandles.has(profile.username);
              return (
                <article
                  key={profile.username}
                  onClick={() => onSelectProfile(profile, 'details')}
                  className="group bg-white border border-stone-200 hover:border-stone-300 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(17,17,17,0.06)] rounded-2xl p-6 flex flex-col justify-between transition-[transform,border-color,box-shadow] duration-150 cursor-pointer"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-stone-950 text-white text-sm font-semibold flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.03]">
                          {getInitials(profile.displayName)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-stone-950 truncate group-hover:text-blue-700 transition-colors">
                            {profile.displayName}
                          </h3>
                          <p className="font-mono text-xs text-blue-700 truncate">
                            @{profile.username}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProfile(profile, 'qr');
                        }}
                        aria-label={`Show QR code for @${profile.username}`}
                        title={`Show QR code for @${profile.username}`}
                        className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        <QrCode className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    {profile.headline && (
                      <p className="mt-3 text-sm text-stone-700 line-clamp-2">
                        {profile.headline}
                      </p>
                    )}

                    <div className="mt-4 space-y-1.5 text-xs text-stone-600">
                      {profile.publicEmail && (
                        <div className="flex items-center gap-2 truncate">
                          <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
                          <span className="truncate">{profile.publicEmail}</span>
                        </div>
                      )}
                      {profile.publicPhone && (
                        <div className="flex items-center gap-2 truncate">
                          <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
                          <span className="font-mono tabular-nums truncate">
                            {profile.publicPhone}
                          </span>
                        </div>
                      )}
                      {profile.location && (
                        <div className="flex items-center gap-2 truncate">
                          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
                          <span className="truncate">{profile.location}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-stone-400">
                      {profile.isSample ? 'Example card' : 'Live card'}
                      {isSaved && <span className="text-emerald-700 font-medium"> · Saved</span>}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProfile(profile, 'details');
                      }}
                      aria-label={`View @${profile.username} contact card`}
                      className="text-sm font-medium text-stone-950 group-hover:text-blue-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>Open Card</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Quiet Consumer Trust Strip (Replaces developer "Free Tier" nav tab) */}
      <section
        aria-label="How it stays free and private"
        className="pt-8 border-t border-stone-200/90 grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <div>
          <h3 className="text-sm font-semibold text-stone-950">01. Free forever, $0/month</h3>
          <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
            No trials, subscriptions, or paywalled QR codes. Claim your unique handle once and keep it updated whenever your contact details change.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-stone-950">02. Private personal vault</h3>
          <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
            Your saved contacts stay strictly private to your account. Public cards only display the exact fields you choose to share.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-stone-950">03. Open vCard &amp; PNG QR</h3>
          <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
            Every card exports as an open standard vCard (.vcf) and crisp PNG QR image so your contacts work natively on iOS, Android, and desktop.
          </p>
        </div>
      </section>
    </div>
  );
};

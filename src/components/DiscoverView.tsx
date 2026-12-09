import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowRight,
  RefreshCw,
  MapPin,
  Mail,
  Phone,
  QrCode,
} from 'lucide-react';
import type { PublicProfile, SavedContactInput } from '../types/contacts';
import {
  DIRECTORY_REGIONS,
  EMERGENCY_NUMBERS,
  PUBLIC_NUMBERS,
  TELEPHONE_DIRECTORIES,
  type DirectoryRegion,
} from '../data/publicDirectories';
import { filterPublicProfiles, normalizeUsername, validateUsername } from '../utils/validation';
import {
  filterEmergencyNumbers,
  filterPublicNumbers,
  filterTelephoneDirectories,
  type QrPayloadResult,
} from '../utils/qrPayload';
import { getInitials } from '../utils/vcard';
import {
  EmergencyNumbersSection,
  PublicNumbersSection,
  TelephoneDirectoriesSection,
} from './PublicDirectorySections';

export type DirectoryViewFilter =
  | 'all'
  | 'emergency'
  | 'public-numbers'
  | 'telephone-directories'
  | 'handles';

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
  savedHandles: Set<string>;
  onSaveDirectoryContact: (input: SavedContactInput) => Promise<void>;
  onOpenPhoneQr: (payload: QrPayloadResult) => void;
}

const DIRECTORY_TABS: { id: DirectoryViewFilter; label: string }[] = [
  { id: 'all', label: 'All Views' },
  { id: 'emergency', label: 'Emergency Numbers' },
  { id: 'public-numbers', label: 'Public Numbers' },
  { id: 'telephone-directories', label: 'Telephone Directories' },
  { id: 'handles', label: '@Username Handles' },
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
  savedHandles,
  onSaveDirectoryContact,
  onOpenPhoneQr,
}) => {
  const [handleInput, setHandleInput] = useState('');
  const [directoryView, setDirectoryView] = useState<DirectoryViewFilter>('all');
  const [region, setRegion] = useState<DirectoryRegion>('ALL');
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const filteredEmergency = useMemo(
    () => filterEmergencyNumbers(EMERGENCY_NUMBERS, region, directoryQuery),
    [region, directoryQuery]
  );

  const filteredPublicNumbers = useMemo(
    () => filterPublicNumbers(PUBLIC_NUMBERS, region, directoryQuery),
    [region, directoryQuery]
  );

  const filteredDirectories = useMemo(
    () => filterTelephoneDirectories(TELEPHONE_DIRECTORIES, region, directoryQuery),
    [region, directoryQuery]
  );

  const filteredProfiles = useMemo(
    () => filterPublicProfiles(profiles, directoryQuery),
    [profiles, directoryQuery]
  );

  async function handleSubmitLookup(e: React.FormEvent) {
    e.preventDefault();
    const check = validateUsername(handleInput);
    if (!check.valid) {
      setLocalError(check.error || 'Enter a valid @username to look up.');
      return;
    }
    setLocalError(null);
    await onLookupHandle(check.normalized);
  }

  return (
    <div className="space-y-10">
      {/* Primary Focal Anchor: Instant @username Lookup */}
      <section aria-labelledby="discover-heading" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-8">
            <h1
              id="discover-heading"
              className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
            >
              Find any contact forever by @username
            </h1>
            <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-2xl">
              Look up permanent @username cards, scan QR codes, or browse emergency numbers, public helplines, and telephone directories—stored free with zero subscriptions.
            </p>

            <form onSubmit={handleSubmitLookup} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-2xl">
              <div className="relative flex-1">
                <label htmlFor="handle-lookup-input" className="sr-only">
                  Look up a unique @username
                </label>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-medium text-slate-400"
                >
                  @
                </span>
                <input
                  id="handle-lookup-input"
                  type="text"
                  value={handleInput}
                  onChange={(e) => {
                    setHandleInput(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="Enter username (e.g. alexrivera)"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full h-11 pl-8 pr-4 font-mono text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={lookupBusy}
                className="h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lookupBusy ? 'Looking up...' : 'Look Up Handle'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            {(localError || lookupFeedback) && (
              <div
                role="status"
                className={`mt-3 text-sm flex flex-wrap items-center gap-x-3 gap-y-1 ${
                  localError || lookupFeedback?.type === 'error'
                    ? 'text-red-600'
                    : 'text-slate-700'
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

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
              <span>Quick lookup:</span>
              {profiles.slice(0, 4).map((p, idx) => (
                <React.Fragment key={p.username}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => {
                      setHandleInput(p.username);
                      onSelectProfile(p, 'details');
                    }}
                    className="font-mono text-slate-700 hover:text-blue-700 hover:underline cursor-pointer"
                  >
                    @{p.username}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 lg:border-l lg:border-slate-100 lg:pl-8 pt-6 lg:pt-0 border-t lg:border-t-0 border-slate-100 space-y-3">
            <p className="text-sm font-semibold text-slate-900">Want your own permanent handle?</p>
            <p className="text-sm text-slate-600 leading-relaxed">
              Reserve your unique <span className="font-mono text-xs text-slate-800">@username</span> once and share a scannable QR code or link that always reflects your latest contact details.
            </p>
            <button
              type="button"
              onClick={() => onGoClaimHandle()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline cursor-pointer"
            >
              <span>Check username availability</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Unified Directory Filter Toolbar */}
      <div className="space-y-3 pb-4 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Directory views"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
          >
            {DIRECTORY_TABS.map((tab) => {
              const active = directoryView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDirectoryView(tab.id)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p className="hidden md:block text-xs text-slate-500 tabular-nums whitespace-nowrap">
            {filteredEmergency.length} emergency · {filteredPublicNumbers.length} public ·{' '}
            {filteredDirectories.length} directories · {filteredProfiles.length} handles
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="sm:w-52 shrink-0">
            <label htmlFor="directory-region" className="sr-only">
              Filter by region
            </label>
            <select
              id="directory-region"
              value={region}
              onChange={(e) => setRegion(e.target.value as DirectoryRegion)}
              className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 cursor-pointer"
            >
              {DIRECTORY_REGIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1">
            <label htmlFor="directory-search" className="sr-only">
              Search all directories
            </label>
            <Search
              className="pointer-events-none w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="directory-search"
              type="search"
              value={directoryQuery}
              onChange={(e) => setDirectoryQuery(e.target.value)}
              placeholder="Search emergency numbers, citizen helplines, organizations, or @handles..."
              className="w-full h-10 pl-9 pr-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </div>

      {/* Default View 1: Emergency Numbers */}
      {(directoryView === 'all' || directoryView === 'emergency') && (
        <EmergencyNumbersSection
          entries={filteredEmergency}
          compact={directoryView === 'all' && !directoryQuery && region === 'ALL'}
          onViewAll={() => setDirectoryView('emergency')}
          onSaveContact={onSaveDirectoryContact}
          onOpenQr={onOpenPhoneQr}
        />
      )}

      {/* Default View 2: Public Numbers */}
      {(directoryView === 'all' || directoryView === 'public-numbers') && (
        <PublicNumbersSection
          entries={filteredPublicNumbers}
          compact={directoryView === 'all' && !directoryQuery && region === 'ALL'}
          onViewAll={() => setDirectoryView('public-numbers')}
          onSaveContact={onSaveDirectoryContact}
          onOpenQr={onOpenPhoneQr}
        />
      )}

      {/* Default View 3: Telephone Directories */}
      {(directoryView === 'all' || directoryView === 'telephone-directories') && (
        <TelephoneDirectoriesSection
          entries={filteredDirectories}
          compact={directoryView === 'all' && !directoryQuery && region === 'ALL'}
          onViewAll={() => setDirectoryView('telephone-directories')}
          onSaveContact={onSaveDirectoryContact}
          onOpenQr={onOpenPhoneQr}
        />
      )}

      {/* Default View 4: Community @Username Handles */}
      {(directoryView === 'all' || directoryView === 'handles') && (
        <section aria-labelledby="directory-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 id="directory-heading" className="text-xl font-bold text-slate-900">
                Community @Username Directory
              </h2>
              <p className="mt-1 text-sm text-slate-500 tabular-nums">
                {filteredProfiles.length} {filteredProfiles.length === 1 ? 'contact' : 'contacts'}{' '}
                {hasLiveProfiles
                  ? '· Live public database'
                  : '· Showing example cards until first handle is claimed'}
              </p>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh public directory"
              className="h-9 px-3 inline-flex items-center gap-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 hover:text-slate-900 rounded-lg transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-slate-200" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-slate-200 rounded w-1/2" />
                      <div className="h-3 bg-slate-100 rounded w-1/3" />
                    </div>
                  </div>
                  <div className="h-3 bg-slate-100 rounded w-4/5" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : filteredProfiles.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-base font-medium text-slate-900">
                No @username profiles match &ldquo;{directoryQuery}&rdquo;
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try searching a different keyword or claim your own @username in the directory.
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setDirectoryQuery('')}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Clear filter
                </button>
                <button
                  type="button"
                  onClick={() => onGoClaimHandle()}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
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
                    className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-6 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-slate-900 text-white text-sm font-semibold flex items-center justify-center shrink-0">
                            {getInitials(profile.displayName)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base font-semibold text-slate-900 truncate">
                              {profile.displayName}
                            </h3>
                            <p className="font-mono text-xs text-blue-700 truncate">
                              @{profile.username}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectProfile(profile, 'qr')}
                          aria-label={`Show QR code for @${profile.username}`}
                          className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
                        >
                          <QrCode className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {profile.headline && (
                        <p className="mt-3 text-sm text-slate-700 line-clamp-2">
                          {profile.headline}
                        </p>
                      )}

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        {profile.publicEmail && (
                          <div className="flex items-center gap-2 truncate">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="truncate">{profile.publicEmail}</span>
                          </div>
                        )}
                        {profile.publicPhone && (
                          <div className="flex items-center gap-2 truncate">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="font-mono tabular-nums truncate">
                              {profile.publicPhone}
                            </span>
                          </div>
                        )}
                        {profile.location && (
                          <div className="flex items-center gap-2 truncate">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="truncate">{profile.location}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-400">
                        {profile.isSample ? 'Example card' : 'Public card'}
                        {isSaved ? ' · Saved' : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectProfile(profile, 'details')}
                        aria-label={`View @${profile.username} contact card`}
                        className="text-sm font-medium text-slate-900 hover:text-blue-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>Open Card</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

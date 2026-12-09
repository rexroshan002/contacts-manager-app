import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import type { SavedContactInput } from '../types/contacts';
import {
  DIRECTORY_REGIONS,
  EMERGENCY_NUMBERS,
  PUBLIC_NUMBERS,
  TELEPHONE_DIRECTORIES,
  type DirectoryRegion,
} from '../data/publicDirectories';
import {
  filterEmergencyNumbers,
  filterPublicNumbers,
  filterTelephoneDirectories,
  type QrPayloadResult,
} from '../utils/qrPayload';
import {
  EmergencyNumbersSection,
  PublicNumbersSection,
  TelephoneDirectoriesSection,
} from './PublicDirectorySections';

export type PublicDirectoryCategory =
  | 'all'
  | 'emergency'
  | 'public-numbers'
  | 'telephone-directories';

interface DirectoriesViewProps {
  initialCategory?: PublicDirectoryCategory;
  savedPhones: Set<string>;
  onSaveDirectoryContact: (input: SavedContactInput) => Promise<void>;
  onOpenPhoneQr: (payload: QrPayloadResult) => void;
}

const CATEGORY_TABS: { id: PublicDirectoryCategory; label: string }[] = [
  { id: 'all', label: 'All Directories' },
  { id: 'emergency', label: 'Emergency Numbers' },
  { id: 'public-numbers', label: 'Public Numbers' },
  { id: 'telephone-directories', label: 'Telephone Directories' },
];

const REGION_SHORT_LABELS: Record<DirectoryRegion, string> = {
  ALL: 'All Regions',
  US: 'US',
  UK: 'UK',
  IN: 'India',
  CA: 'Canada',
  EU: 'EU',
  AU: 'Australia',
};

export const DirectoriesView: React.FC<DirectoriesViewProps> = ({
  initialCategory = 'all',
  savedPhones,
  onSaveDirectoryContact,
  onOpenPhoneQr,
}) => {
  const [category, setCategory] = useState<PublicDirectoryCategory>(initialCategory);
  const [region, setRegion] = useState<DirectoryRegion>('ALL');
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  // Press '/' to jump directly to directory search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredEmergency = useMemo(
    () => filterEmergencyNumbers(EMERGENCY_NUMBERS, region, query),
    [region, query]
  );

  const filteredPublicNumbers = useMemo(
    () => filterPublicNumbers(PUBLIC_NUMBERS, region, query),
    [region, query]
  );

  const filteredDirectories = useMemo(
    () => filterTelephoneDirectories(TELEPHONE_DIRECTORIES, region, query),
    [region, query]
  );

  const hasActiveFilters = region !== 'ALL' || query.trim().length > 0;

  function resetFilters() {
    setRegion('ALL');
    setQuery('');
  }

  return (
    <div className="space-y-8 animate-view-in">
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-950">
          Public &amp; Emergency Directories
        </h1>
        <p className="mt-2 text-sm sm:text-base text-stone-600 leading-relaxed">
          Verified emergency dispatch lines, civic 311/211 helplines, and national telephone directories. Click any number to dial, generate a scan-to-dial QR code, or save it offline to your vault.
        </p>
      </div>

      {/* Unified Filter Controls */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Public directory categories"
            className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto max-w-full"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(tab.id)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-[color,background-color,box-shadow] duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-stone-950 shadow-sm'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 lg:max-w-sm">
            <label htmlFor="public-dir-search" className="sr-only">
              Search public directories
            </label>
            <Search
              className="pointer-events-none w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              id="public-dir-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && query) setQuery('');
              }}
              placeholder="Filter by number, service, or agency..."
              className="w-full h-10 pl-9 pr-10 text-sm text-stone-950 bg-stone-50 border border-stone-200 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 rounded cursor-pointer"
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
        </div>

        {/* Instant 1-Click Region Bar */}
        <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter by country or region"
            className="flex flex-wrap items-center gap-1.5"
          >
            {DIRECTORY_REGIONS.map((r) => {
              const active = region === r.code;
              return (
                <button
                  key={r.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRegion(r.code)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-stone-950 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-950'
                  }`}
                >
                  {REGION_SHORT_LABELS[r.code]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-stone-500 tabular-nums">
            <span>
              {filteredEmergency.length} emergency · {filteredPublicNumbers.length} public ·{' '}
              {filteredDirectories.length} switchboards
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-blue-700 hover:underline font-medium cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {(category === 'all' || category === 'emergency') && (
        <EmergencyNumbersSection
          entries={filteredEmergency}
          compact={category === 'all' && !hasActiveFilters}
          onViewAll={() => setCategory('emergency')}
          savedPhones={savedPhones}
          onSaveContact={onSaveDirectoryContact}
          onOpenQr={onOpenPhoneQr}
          onResetFilters={hasActiveFilters ? resetFilters : undefined}
        />
      )}

      {(category === 'all' || category === 'public-numbers') && (
        <PublicNumbersSection
          entries={filteredPublicNumbers}
          compact={category === 'all' && !hasActiveFilters}
          onViewAll={() => setCategory('public-numbers')}
          savedPhones={savedPhones}
          onSaveContact={onSaveDirectoryContact}
          onOpenQr={onOpenPhoneQr}
          onResetFilters={hasActiveFilters ? resetFilters : undefined}
        />
      )}

      {(category === 'all' || category === 'telephone-directories') && (
        <TelephoneDirectoriesSection
          entries={filteredDirectories}
          compact={category === 'all' && !hasActiveFilters}
          onViewAll={() => setCategory('telephone-directories')}
          savedPhones={savedPhones}
          onSaveContact={onSaveDirectoryContact}
          onOpenQr={onOpenPhoneQr}
          onResetFilters={hasActiveFilters ? resetFilters : undefined}
        />
      )}
    </div>
  );
};

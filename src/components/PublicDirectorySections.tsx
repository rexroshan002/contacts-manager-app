import React, { useState } from 'react';
import { Phone, Copy, Check, QrCode, UserPlus, ExternalLink, ArrowRight } from 'lucide-react';
import type {
  EmergencyNumberEntry,
  PublicNumberEntry,
  TelephoneDirectoryEntry,
} from '../data/publicDirectories';
import type { SavedContactInput } from '../types/contacts';
import { buildPhoneEntryQrPayload, type QrPayloadResult } from '../utils/qrPayload';
import { normalizePhoneKey } from '../utils/validation';

interface DirectoryActionsProps {
  savedPhones: Set<string>;
  onSaveContact: (input: SavedContactInput) => Promise<void>;
  onOpenQr: (payload: QrPayloadResult) => void;
  onResetFilters?: () => void;
}

interface EmergencySectionProps extends DirectoryActionsProps {
  entries: EmergencyNumberEntry[];
  compact?: boolean;
  onViewAll?: () => void;
}

export const EmergencyNumbersSection: React.FC<EmergencySectionProps> = ({
  entries,
  compact = false,
  onViewAll,
  savedPhones,
  onSaveContact,
  onOpenQr,
  onResetFilters,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() => new Set());

  const visibleEntries = compact ? entries.slice(0, 4) : entries;

  async function copyNumber(id: string, num: string) {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  }

  async function saveEntry(entry: EmergencyNumberEntry) {
    await onSaveContact({
      name: `${entry.service} (${entry.region})`,
      phone: entry.number,
      email: '',
      notes: `${entry.category} · ${entry.availability} · ${entry.description}`.slice(0, 290),
      linkedUsername: '',
    });
    setLocalSavedIds((prev) => new Set(prev).add(entry.id));
  }

  return (
    <section aria-labelledby="emergency-numbers-heading" className="space-y-4 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 id="emergency-numbers-heading" className="text-xl font-bold text-stone-950">
            Emergency Numbers
          </h2>
          <p className="mt-1 text-sm text-stone-500 tabular-nums">
            {entries.length} verified emergency {entries.length === 1 ? 'line' : 'lines'} · Direct call, QR scan, or save offline
          </p>
        </div>

        {compact && onViewAll && entries.length > 4 && (
          <button
            type="button"
            onClick={onViewAll}
            className="group inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <span>View all {entries.length} emergency numbers</span>
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {visibleEntries.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-stone-600">No emergency numbers match your current filter.</p>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-3.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 active:scale-[0.98] rounded-lg transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleEntries.map((entry) => {
            const dialable = normalizePhoneKey(entry.number);
            const isSaved = localSavedIds.has(entry.id) || savedPhones.has(dialable);
            const isCopied = copiedId === entry.id;
            return (
              <article
                key={entry.id}
                className="group bg-white border border-stone-200 hover:border-stone-300 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(17,17,17,0.06)] rounded-xl p-5 flex flex-col justify-between transition-[transform,border-color,box-shadow] duration-150"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-red-700">
                      Emergency · {entry.category}
                    </span>
                    <span className="text-stone-500">{entry.region}</span>
                  </div>

                  <a
                    href={`tel:${dialable}`}
                    title={`Call ${entry.number}`}
                    className="mt-2.5 inline-flex items-baseline gap-1.5 font-mono text-2xl font-bold tracking-tight text-stone-950 hover:text-red-700 tabular-nums transition-colors"
                  >
                    <span>{entry.number}</span>
                  </a>

                  <h3 className="mt-1.5 text-sm font-semibold text-stone-950">
                    {entry.service}
                  </h3>

                  <p className="mt-1 text-xs text-stone-500 leading-relaxed line-clamp-2">
                    {entry.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-stone-400 truncate">
                    {isCopied ? (
                      <span className="text-emerald-700 font-medium">Copied {entry.number}</span>
                    ) : isSaved ? (
                      <span className="text-emerald-700 font-medium">Saved in Vault</span>
                    ) : (
                      entry.availability
                    )}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyNumber(entry.id, entry.number)}
                      aria-label={`Copy ${entry.service} number ${entry.number}`}
                      title={isCopied ? 'Copied!' : `Copy ${entry.number}`}
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 animate-check-pop" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenQr(
                          buildPhoneEntryQrPayload(
                            entry.service,
                            `${entry.regionLabel} · ${entry.category}`,
                            entry.number
                          )
                        )
                      }
                      aria-label={`Show QR code for ${entry.service}`}
                      title="Show dial QR code"
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => saveEntry(entry)}
                      aria-label={
                        isSaved
                          ? `${entry.service} saved in My Vault`
                          : `Save ${entry.service} to My Vault`
                      }
                      title={isSaved ? 'Saved in My Vault' : 'Save to My Vault'}
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 disabled:text-emerald-600 disabled:hover:bg-transparent disabled:cursor-default rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                    >
                      {isSaved ? (
                        <Check className="w-3.5 h-3.5 animate-check-pop" aria-hidden="true" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

interface PublicNumbersSectionProps extends DirectoryActionsProps {
  entries: PublicNumberEntry[];
  compact?: boolean;
  onViewAll?: () => void;
}

export const PublicNumbersSection: React.FC<PublicNumbersSectionProps> = ({
  entries,
  compact = false,
  onViewAll,
  savedPhones,
  onSaveContact,
  onOpenQr,
  onResetFilters,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() => new Set());

  const visibleEntries = compact ? entries.slice(0, 6) : entries;

  async function copyNumber(id: string, num: string) {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  }

  async function saveEntry(entry: PublicNumberEntry) {
    await onSaveContact({
      name: `${entry.name} (${entry.region})`,
      phone: entry.number,
      email: '',
      notes: `${entry.category} · ${entry.hours} · ${entry.description}`.slice(0, 290),
      linkedUsername: '',
    });
    setLocalSavedIds((prev) => new Set(prev).add(entry.id));
  }

  return (
    <section aria-labelledby="public-numbers-heading" className="space-y-4 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 id="public-numbers-heading" className="text-xl font-bold text-stone-950">
            Public Numbers &amp; Citizen Helplines
          </h2>
          <p className="mt-1 text-sm text-stone-500 tabular-nums">
            {entries.length} public {entries.length === 1 ? 'service' : 'services'} · Civic 311, health advice, utilities, and fraud reporting
          </p>
        </div>

        {compact && onViewAll && entries.length > 6 && (
          <button
            type="button"
            onClick={onViewAll}
            className="group inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <span>View all {entries.length} public numbers</span>
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {visibleEntries.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-stone-600">No public numbers match your current filter.</p>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-3.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 active:scale-[0.98] rounded-lg transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleEntries.map((entry) => {
            const dialable = normalizePhoneKey(entry.number);
            const isSaved = localSavedIds.has(entry.id) || savedPhones.has(dialable);
            const isCopied = copiedId === entry.id;
            return (
              <article
                key={entry.id}
                className="group bg-white border border-stone-200 hover:border-stone-300 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(17,17,17,0.06)] rounded-xl p-5 flex flex-col justify-between transition-[transform,border-color,box-shadow] duration-150"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                    <span>
                      {entry.category} · {entry.regionLabel}
                    </span>
                    <a
                      href={`tel:${dialable}`}
                      title={`Call ${entry.number}`}
                      className="font-mono text-sm font-semibold text-blue-700 hover:text-blue-800 hover:underline tabular-nums shrink-0"
                    >
                      {entry.number}
                    </a>
                  </div>

                  <h3 className="mt-2 text-base font-semibold text-stone-950">{entry.name}</h3>
                  <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                    {entry.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-stone-400 truncate">
                    {isCopied ? (
                      <span className="text-emerald-700 font-medium">Copied {entry.number}</span>
                    ) : isSaved ? (
                      <span className="text-emerald-700 font-medium">Saved in Vault</span>
                    ) : (
                      entry.hours
                    )}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={`tel:${dialable}`}
                      aria-label={`Call ${entry.name} at ${entry.number}`}
                      title={`Call ${entry.number}`}
                      className="p-2 text-stone-500 hover:text-blue-700 hover:bg-stone-100 active:scale-95 rounded-md transition-[transform,color,background-color] duration-150"
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => copyNumber(entry.id, entry.number)}
                      aria-label={`Copy ${entry.name} number`}
                      title={isCopied ? 'Copied!' : `Copy ${entry.number}`}
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 animate-check-pop" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenQr(
                          buildPhoneEntryQrPayload(
                            entry.name,
                            `${entry.regionLabel} · ${entry.category}`,
                            entry.number
                          )
                        )
                      }
                      aria-label={`Show QR code for ${entry.name}`}
                      title="Show dial QR code"
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => saveEntry(entry)}
                      aria-label={
                        isSaved
                          ? `${entry.name} saved in My Vault`
                          : `Save ${entry.name} to My Vault`
                      }
                      title={isSaved ? 'Saved in My Vault' : 'Save to My Vault'}
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 disabled:text-emerald-600 disabled:hover:bg-transparent disabled:cursor-default rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                    >
                      {isSaved ? (
                        <Check className="w-3.5 h-3.5 animate-check-pop" aria-hidden="true" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

interface TelephoneDirectoriesSectionProps extends DirectoryActionsProps {
  entries: TelephoneDirectoryEntry[];
  compact?: boolean;
  onViewAll?: () => void;
}

export const TelephoneDirectoriesSection: React.FC<TelephoneDirectoriesSectionProps> = ({
  entries,
  compact = false,
  onViewAll,
  savedPhones,
  onSaveContact,
  onOpenQr,
  onResetFilters,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() => new Set());

  const visibleEntries = compact ? entries.slice(0, 6) : entries;

  async function copyNumber(id: string, num: string) {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  }

  async function saveEntry(entry: TelephoneDirectoryEntry) {
    await onSaveContact({
      name: entry.organization,
      phone: entry.number,
      email: '',
      notes: `${entry.department} · ${entry.city}, ${entry.regionLabel} · ${entry.hours}`.slice(0, 290),
      linkedUsername: '',
    });
    setLocalSavedIds((prev) => new Set(prev).add(entry.id));
  }

  return (
    <section aria-labelledby="telephone-directories-heading" className="space-y-4 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 id="telephone-directories-heading" className="text-xl font-bold text-stone-950">
            Telephone Directories
          </h2>
          <p className="mt-1 text-sm text-stone-500 tabular-nums">
            {entries.length} listed {entries.length === 1 ? 'organization' : 'organizations'} · Government, healthcare, transit, and civic switchboards
          </p>
        </div>

        {compact && onViewAll && entries.length > 6 && (
          <button
            type="button"
            onClick={onViewAll}
            className="group inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <span>View all {entries.length} directory listings</span>
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {visibleEntries.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-stone-600">
            No telephone directory listings match your current filter.
          </p>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-3.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 active:scale-[0.98] rounded-lg transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/70 text-xs font-medium text-stone-500">
                  <th className="py-3 px-4 sm:px-5">Organization &amp; Department</th>
                  <th className="py-3 px-4 hidden md:table-cell">Category &amp; Region</th>
                  <th className="py-3 px-4">Telephone</th>
                  <th className="py-3 px-4 hidden lg:table-cell">Hours</th>
                  <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {visibleEntries.map((entry) => {
                  const dialable = normalizePhoneKey(entry.number);
                  const isSaved = localSavedIds.has(entry.id) || savedPhones.has(dialable);
                  const isCopied = copiedId === entry.id;
                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-stone-50/80 transition-colors duration-150"
                    >
                      <td className="py-3.5 px-4 sm:px-5 align-middle">
                        <div className="font-medium text-stone-950 flex items-center gap-1.5">
                          <span>{entry.organization}</span>
                          {entry.website && (
                            <a
                              href={entry.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Visit ${entry.organization} website`}
                              title={`Open ${entry.organization} website`}
                              className="text-stone-400 hover:text-blue-700 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <div className="text-xs text-stone-500 mt-0.5">{entry.department}</div>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell align-middle text-xs text-stone-600 whitespace-nowrap">
                        {entry.category} · {entry.regionLabel}
                      </td>
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <a
                          href={`tel:${dialable}`}
                          title={`Call ${entry.number}`}
                          className="font-mono text-sm font-medium text-stone-950 hover:text-blue-700 hover:underline tabular-nums transition-colors"
                        >
                          {entry.number}
                        </a>
                      </td>
                      <td className="py-3.5 px-4 hidden lg:table-cell align-middle text-xs text-stone-500 whitespace-nowrap">
                        {entry.hours}
                      </td>
                      <td className="py-3.5 px-4 sm:px-5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => copyNumber(entry.id, entry.number)}
                            aria-label={`Copy telephone number for ${entry.organization}`}
                            title={isCopied ? 'Copied!' : `Copy ${entry.number}`}
                            className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="w-4 h-4 text-emerald-600 animate-check-pop" aria-hidden="true" />
                            ) : (
                              <Copy className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenQr(
                                buildPhoneEntryQrPayload(
                                  entry.organization,
                                  `${entry.department} · ${entry.regionLabel}`,
                                  entry.number
                                )
                              )
                            }
                            aria-label={`Show QR code for ${entry.organization}`}
                            title="Show dial QR code"
                            className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                          >
                            <QrCode className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isSaved}
                            onClick={() => saveEntry(entry)}
                            aria-label={
                              isSaved
                                ? `${entry.organization} saved in My Vault`
                                : `Save ${entry.organization} to My Vault`
                            }
                            title={isSaved ? 'Saved in My Vault' : 'Save to My Vault'}
                            className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 active:scale-95 disabled:text-emerald-600 disabled:hover:bg-transparent disabled:cursor-default rounded-md transition-[transform,color,background-color] duration-150 cursor-pointer"
                          >
                            {isSaved ? (
                              <Check className="w-4 h-4 animate-check-pop" aria-hidden="true" />
                            ) : (
                              <UserPlus className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

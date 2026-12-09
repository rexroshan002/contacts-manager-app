import React, { useState } from 'react';
import { Phone, Copy, Check, QrCode, UserPlus, ExternalLink } from 'lucide-react';
import type {
  EmergencyNumberEntry,
  PublicNumberEntry,
  TelephoneDirectoryEntry,
} from '../data/publicDirectories';
import type { SavedContactInput } from '../types/contacts';
import { buildPhoneEntryQrPayload, type QrPayloadResult } from '../utils/qrPayload';

interface DirectoryActionsProps {
  onSaveContact: (input: SavedContactInput) => Promise<void>;
  onOpenQr: (payload: QrPayloadResult) => void;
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
  onSaveContact,
  onOpenQr,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());

  const visibleEntries = compact ? entries.slice(0, 4) : entries;

  async function copyNumber(id: string, num: string) {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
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
    setSavedIds((prev) => new Set(prev).add(entry.id));
  }

  return (
    <section aria-labelledby="emergency-numbers-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 id="emergency-numbers-heading" className="text-xl font-bold text-slate-900">
            Emergency Numbers
          </h2>
          <p className="mt-1 text-sm text-slate-500 tabular-nums">
            {entries.length} verified emergency {entries.length === 1 ? 'line' : 'lines'} · Direct call, QR scan, or save offline
          </p>
        </div>

        {compact && onViewAll && entries.length > 4 && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-sm font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            View all {entries.length} emergency numbers
          </button>
        )}
      </div>

      {visibleEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No emergency numbers match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleEntries.map((entry) => {
            const dialable = entry.number.replace(/[^\d+]/g, '');
            const isSaved = savedIds.has(entry.id);
            return (
              <article
                key={entry.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-red-700">
                      Emergency · {entry.category}
                    </span>
                    <span className="text-slate-500">{entry.region}</span>
                  </div>

                  <a
                    href={`tel:${dialable}`}
                    className="mt-2.5 block font-mono text-2xl font-bold tracking-tight text-slate-900 hover:text-red-700 tabular-nums transition-colors"
                  >
                    {entry.number}
                  </a>

                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
                    {entry.service}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500 leading-relaxed line-clamp-2">
                    {entry.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 truncate">{entry.availability}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyNumber(entry.id, entry.number)}
                      aria-label={`Copy ${entry.service} number ${entry.number}`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                    >
                      {copiedId === entry.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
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
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => saveEntry(entry)}
                      aria-label={`Save ${entry.service} to My Vault`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:text-emerald-600 rounded-md transition-colors cursor-pointer"
                    >
                      {isSaved ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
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
  onSaveContact,
  onOpenQr,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());

  const visibleEntries = compact ? entries.slice(0, 6) : entries;

  async function copyNumber(id: string, num: string) {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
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
    setSavedIds((prev) => new Set(prev).add(entry.id));
  }

  return (
    <section aria-labelledby="public-numbers-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 id="public-numbers-heading" className="text-xl font-bold text-slate-900">
            Public Numbers &amp; Citizen Helplines
          </h2>
          <p className="mt-1 text-sm text-slate-500 tabular-nums">
            {entries.length} public {entries.length === 1 ? 'service' : 'services'} · Civic 311, health advice, utilities, and fraud reporting
          </p>
        </div>

        {compact && onViewAll && entries.length > 6 && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-sm font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            View all {entries.length} public numbers
          </button>
        )}
      </div>

      {visibleEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No public numbers match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleEntries.map((entry) => {
            const dialable = entry.number.replace(/[^\d+]/g, '');
            const isSaved = savedIds.has(entry.id);
            return (
              <article
                key={entry.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {entry.category} · {entry.regionLabel}
                    </span>
                    <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums shrink-0">
                      {entry.number}
                    </span>
                  </div>

                  <h3 className="mt-2 text-base font-semibold text-slate-900">{entry.name}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {entry.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 truncate">{entry.hours}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={`tel:${dialable}`}
                      aria-label={`Call ${entry.name} at ${entry.number}`}
                      className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-slate-100 rounded-md transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => copyNumber(entry.id, entry.number)}
                      aria-label={`Copy ${entry.name} number`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                    >
                      {copiedId === entry.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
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
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => saveEntry(entry)}
                      aria-label={`Save ${entry.name} to My Vault`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:text-emerald-600 rounded-md transition-colors cursor-pointer"
                    >
                      {isSaved ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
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
  onSaveContact,
  onOpenQr,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());

  const visibleEntries = compact ? entries.slice(0, 6) : entries;

  async function copyNumber(id: string, num: string) {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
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
    setSavedIds((prev) => new Set(prev).add(entry.id));
  }

  return (
    <section aria-labelledby="telephone-directories-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 id="telephone-directories-heading" className="text-xl font-bold text-slate-900">
            Telephone Directories
          </h2>
          <p className="mt-1 text-sm text-slate-500 tabular-nums">
            {entries.length} listed {entries.length === 1 ? 'organization' : 'organizations'} · Government, healthcare, transit, and civic switchboards
          </p>
        </div>

        {compact && onViewAll && entries.length > 6 && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-sm font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            View all {entries.length} directory listings
          </button>
        )}
      </div>

      {visibleEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No telephone directory listings match your current filter.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 sm:px-5">Organization &amp; Department</th>
                  <th className="py-3 px-4 hidden md:table-cell">Category &amp; Region</th>
                  <th className="py-3 px-4">Telephone</th>
                  <th className="py-3 px-4 hidden lg:table-cell">Hours</th>
                  <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleEntries.map((entry) => {
                  const dialable = entry.number.replace(/[^\d+]/g, '');
                  const isSaved = savedIds.has(entry.id);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 sm:px-5 align-middle">
                        <div className="font-medium text-slate-900 flex items-center gap-1.5">
                          <span>{entry.organization}</span>
                          {entry.website && (
                            <a
                              href={entry.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Visit ${entry.organization} website`}
                              className="text-slate-400 hover:text-blue-700"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{entry.department}</div>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell align-middle text-xs text-slate-600 whitespace-nowrap">
                        {entry.category} · {entry.regionLabel}
                      </td>
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <a
                          href={`tel:${dialable}`}
                          className="font-mono text-sm font-medium text-slate-900 hover:text-blue-700 tabular-nums"
                        >
                          {entry.number}
                        </a>
                      </td>
                      <td className="py-3.5 px-4 hidden lg:table-cell align-middle text-xs text-slate-500 whitespace-nowrap">
                        {entry.hours}
                      </td>
                      <td className="py-3.5 px-4 sm:px-5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => copyNumber(entry.id, entry.number)}
                            aria-label={`Copy telephone number for ${entry.organization}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          >
                            {copiedId === entry.id ? (
                              <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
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
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          >
                            <QrCode className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isSaved}
                            onClick={() => saveEntry(entry)}
                            aria-label={`Save ${entry.organization} to My Vault`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:text-emerald-600 rounded-md transition-colors cursor-pointer"
                          >
                            {isSaved ? (
                              <Check className="w-4 h-4" aria-hidden="true" />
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

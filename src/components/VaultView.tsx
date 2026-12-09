import React, { useState, useRef } from 'react';
import type { User } from 'firebase/auth';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Download,
  Cloud,
  Upload,
  AtSign,
  Phone,
  Mail,
  QrCode,
  Copy,
  Check,
  X,
} from 'lucide-react';
import type { SavedContact, SavedContactInput } from '../types/contacts';
import { SCHEMA_LIMITS, validateSavedContactInput } from '../utils/validation';
import { buildContactVCard, downloadVCard, getInitials } from '../utils/vcard';
import { extractReadableError } from '../firebase/errors';

interface VaultViewProps {
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  contacts: SavedContact[];
  loading: boolean;
  localPendingImportCount: number;
  onImportLocalToCloud: () => Promise<void>;
  onAddContact: (input: SavedContactInput) => Promise<void>;
  onUpdateContact: (id: string, input: SavedContactInput) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
  onLookupLinkedHandle: (handle: string) => Promise<void>;
  onOpenContactQr: (contact: SavedContact) => void;
}

const EMPTY_FORM: SavedContactInput = {
  name: '',
  phone: '',
  email: '',
  notes: '',
  linkedUsername: '',
};

export const VaultView: React.FC<VaultViewProps> = ({
  user,
  authBusy,
  onSignIn,
  contacts,
  loading,
  localPendingImportCount,
  onImportLocalToCloud,
  onAddContact,
  onUpdateContact,
  onDeleteContact,
  onLookupLinkedHandle,
  onOpenContactQr,
}) => {
  const [form, setForm] = useState<SavedContactInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = contacts.filter((c) => {
    const q = searchQuery.trim().toLowerCase().replace(/^@+/, '');
    if (!q) return true;
    return [c.name, c.phone, c.email, c.linkedUsername, c.notes]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  async function copyField(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      setCopiedKey(null);
    }
  }

  function startEdit(contact: SavedContact) {
    setEditingId(contact.id);
    setForm({
      name: contact.name,
      phone: contact.phone,
      email: contact.email,
      notes: contact.notes,
      linkedUsername: contact.linkedUsername,
    });
    setErrorMsg(null);
    setConfirmDeleteId(null);
    window.requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrorMsg(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const check = validateSavedContactInput(form);
    if (!check.valid) {
      setErrorMsg(check.errors[0]);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await onUpdateContact(editingId, check.sanitized);
      } else {
        await onAddContact(check.sanitized);
      }
      resetForm();
    } catch (error) {
      setErrorMsg(extractReadableError(error, 'Could not save contact.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await onDeleteContact(id);
      if (editingId === id) resetForm();
      setConfirmDeleteId(null);
    } catch (error) {
      setErrorMsg(extractReadableError(error, 'Could not delete contact.'));
    }
  }

  async function handleImport() {
    setImporting(true);
    try {
      await onImportLocalToCloud();
    } catch (error) {
      setErrorMsg(extractReadableError(error, 'Could not import local contacts.'));
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-8 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-950">
            My Contacts Vault
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            {user
              ? 'Private cloud address book synced permanently to your account across devices.'
              : 'Stored locally in this browser. Sign in with Google anytime to back up your contacts permanently in the cloud.'}
          </p>
        </div>

        {!user && (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-stone-950 hover:bg-stone-800 active:scale-[0.98] disabled:opacity-60 rounded-lg transition-[transform,background-color] duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Cloud className="w-4 h-4" aria-hidden="true" />
            <span>{authBusy ? 'Signing in...' : 'Sync Vault to Cloud'}</span>
          </button>
        )}
      </div>

      {user && localPendingImportCount > 0 && (
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-stone-700">
            You have{' '}
            <span className="font-semibold tabular-nums">{localPendingImportCount}</span>{' '}
            {localPendingImportCount === 1 ? 'contact' : 'contacts'} saved locally before signing in.
          </p>
          <button
            type="button"
            disabled={importing}
            onClick={handleImport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-stone-950 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{importing ? 'Importing...' : 'Import to Cloud Vault'}</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Add / Edit Contact Form */}
        <section
          aria-labelledby="vault-form-heading"
          className={`lg:col-span-5 bg-white border rounded-2xl p-6 transition-colors duration-150 ${
            editingId ? 'border-blue-300 ring-2 ring-blue-50' : 'border-stone-200'
          }`}
        >
          <h2 id="vault-form-heading" className="text-base font-semibold text-stone-950">
            {editingId ? 'Edit Contact' : 'Add Contact'}
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Only visible to you. Link a @username to check their latest public card anytime.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg"
              >
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="vault-name" className="block text-sm font-medium text-stone-700 mb-1">
                Name *
              </label>
              <input
                ref={nameInputRef}
                id="vault-name"
                type="text"
                required
                minLength={SCHEMA_LIMITS.contactNameMin}
                maxLength={SCHEMA_LIMITS.contactNameMax}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Maya Lin"
                className="w-full h-10 px-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="vault-phone" className="block text-sm font-medium text-stone-700 mb-1">
                Phone
              </label>
              <input
                id="vault-phone"
                type="tel"
                maxLength={SCHEMA_LIMITS.phoneMax}
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+1 555-019-8821"
                className="w-full h-10 px-3 font-mono text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="vault-email" className="block text-sm font-medium text-stone-700 mb-1">
                Email
              </label>
              <input
                id="vault-email"
                type="email"
                maxLength={SCHEMA_LIMITS.emailMax}
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="maya@studio.io"
                className="w-full h-10 px-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="vault-username" className="block text-sm font-medium text-stone-700 mb-1">
                Linked @username (optional)
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-stone-400"
                >
                  @
                </span>
                <input
                  id="vault-username"
                  type="text"
                  maxLength={SCHEMA_LIMITS.usernameMax + 1}
                  value={form.linkedUsername}
                  onChange={(e) => setForm((f) => ({ ...f, linkedUsername: e.target.value }))}
                  placeholder="mayalin"
                  className="w-full h-10 pl-7 pr-3 font-mono text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="vault-notes" className="block text-sm font-medium text-stone-700 mb-1">
                Notes
              </label>
              <textarea
                id="vault-notes"
                rows={2}
                maxLength={SCHEMA_LIMITS.notesMax}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="How you met, project context..."
                className="w-full p-3 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 resize-y"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-stone-950 hover:bg-stone-800 active:scale-[0.98] disabled:opacity-60 rounded-lg transition-[transform,background-color] duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>
                  {submitting ? 'Saving...' : editingId ? 'Update Contact' : 'Add Contact'}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* Contacts List */}
        <section aria-labelledby="vault-list-heading" className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 id="vault-list-heading" className="text-base font-semibold text-stone-950 tabular-nums">
              Saved Contacts ({contacts.length})
            </h2>

            <div className="relative w-full sm:w-64">
              <label htmlFor="vault-search" className="sr-only">
                Search saved contacts
              </label>
              <Search
                className="pointer-events-none w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="vault-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vault..."
                className="w-full h-9 pl-9 pr-8 text-sm text-stone-950 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear vault search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 rounded transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-stone-200 rounded-xl p-5 animate-pulse flex items-center gap-4"
                >
                  <div className="w-10 h-10 rounded-lg bg-stone-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-stone-200 rounded w-1/3" />
                    <div className="h-3 bg-stone-100 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
              <p className="text-base font-medium text-stone-950">
                {contacts.length === 0
                  ? 'Your contact vault is empty'
                  : `No saved contacts match "${searchQuery}"`}
              </p>
              <p className="mt-1 text-sm text-stone-500">
                {contacts.length === 0
                  ? 'Add a contact on the left or save anyone directly from Explore or Directories.'
                  : 'Try a different name, phone number, or @username.'}
              </p>
            </div>
          ) : (
            <ul data-testid="vault-contacts-list" className="space-y-3">
              {filtered.map((contact) => (
                <li
                  key={contact.id}
                  className="bg-white border border-stone-200 hover:border-stone-300 hover:shadow-[0_4px_14px_rgba(17,17,17,0.05)] rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-[border-color,box-shadow] duration-150"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-stone-100 text-stone-700 font-semibold text-sm flex items-center justify-center shrink-0">
                      {getInitials(contact.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <h3 className="text-base font-semibold text-stone-950 truncate">
                          {contact.name}
                        </h3>
                        {contact.linkedUsername && (
                          <button
                            type="button"
                            onClick={() => onLookupLinkedHandle(contact.linkedUsername)}
                            className="inline-flex items-center gap-0.5 font-mono text-xs text-blue-700 hover:underline cursor-pointer"
                          >
                            <AtSign className="w-3 h-3" aria-hidden="true" />
                            <span>{contact.linkedUsername}</span>
                          </button>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-600">
                        {contact.phone && (
                          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                            <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
                            <a
                              href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                              className="hover:text-blue-700 hover:underline"
                            >
                              {contact.phone}
                            </a>
                            <button
                              type="button"
                              onClick={() => copyField(`${contact.id}-phone`, contact.phone)}
                              aria-label={`Copy phone for ${contact.name}`}
                              title="Copy phone"
                              className="p-0.5 text-stone-400 hover:text-stone-700 rounded transition-colors cursor-pointer"
                            >
                              {copiedKey === `${contact.id}-phone` ? (
                                <Check className="w-3 h-3 text-emerald-600 animate-check-pop" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3 h-3" aria-hidden="true" />
                              )}
                            </button>
                          </span>
                        )}
                        {contact.email && (
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />
                            <a
                              href={`mailto:${contact.email}`}
                              className="truncate hover:text-blue-700 hover:underline"
                            >
                              {contact.email}
                            </a>
                            <button
                              type="button"
                              onClick={() => copyField(`${contact.id}-email`, contact.email)}
                              aria-label={`Copy email for ${contact.name}`}
                              title="Copy email"
                              className="p-0.5 text-stone-400 hover:text-stone-700 rounded transition-colors cursor-pointer shrink-0"
                            >
                              {copiedKey === `${contact.id}-email` ? (
                                <Check className="w-3 h-3 text-emerald-600 animate-check-pop" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3 h-3" aria-hidden="true" />
                              )}
                            </button>
                          </span>
                        )}
                      </div>

                      {contact.notes && (
                        <p className="mt-2 text-xs text-stone-500 leading-relaxed">
                          {contact.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                    <button
                      type="button"
                      onClick={() => onOpenContactQr(contact)}
                      aria-label={`Show QR code for ${contact.name}`}
                      title="Show QR code"
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadVCard(
                          `${contact.name.toLowerCase().replace(/\s+/g, '_')}.vcf`,
                          buildContactVCard(contact)
                        )
                      }
                      aria-label={`Download vCard for ${contact.name}`}
                      title="Download vCard"
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(contact)}
                      aria-label={`Edit ${contact.name}`}
                      className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                    </button>

                    {confirmDeleteId === contact.id ? (
                      <div className="flex items-center gap-1.5 ml-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(contact.id)}
                          aria-label={`Confirm delete ${contact.name}`}
                          className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-stone-600 hover:text-stone-950 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(contact.id)}
                        aria-label={`Delete ${contact.name}`}
                        className="p-2 text-stone-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

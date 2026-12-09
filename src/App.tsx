import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase/config';
import {
  claimUsernameAndCreateProfile,
  createVaultContact,
  deleteVaultContact,
  ensureUserAccount,
  fetchDiscoverableProfiles,
  importLocalContactsToVault,
  lookupPublicProfile,
  releaseUsernameAndDeleteProfile,
  subscribeToVaultContacts,
  updatePublicProfile,
  updateVaultContact,
} from './firebase/service';
import { extractReadableError } from './firebase/errors';
import { SAMPLE_DIRECTORY_PROFILES } from './data/sampleProfiles';
import type {
  ActiveTab,
  PublicProfile,
  PublicProfileInput,
  SavedContact,
  SavedContactInput,
  UserAccount,
} from './types/contacts';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import {
  mergeDirectoryProfiles,
  normalizePhoneKey,
  normalizeUsername,
} from './utils/validation';
import { getAppBaseUrl } from './utils/vcard';
import {
  buildSavedContactQrPayload,
  type QrPayloadResult,
  type QrShareMode,
} from './utils/qrPayload';
import { TopNav } from './components/TopNav';
import { DiscoverView } from './components/DiscoverView';
import { DirectoriesView, type PublicDirectoryCategory } from './components/DirectoriesView';
import { MyHandleView } from './components/MyHandleView';
import { VaultView } from './components/VaultView';
import { ProfileDetailModal } from './components/ProfileDetailModal';
import { QrShareModal } from './components/QrShareModal';

const LOCAL_VAULT_STORAGE_KEY = 'contacts_manager_local_vault_v1';

function readLocalVault(): SavedContact[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedContact[]) : [];
  } catch {
    return [];
  }
}

function writeLocalVault(items: SavedContact[]): void {
  try {
    window.localStorage.setItem(LOCAL_VAULT_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('explore');
  const [directoryCategory, setDirectoryCategory] = useState<PublicDirectoryCategory>('all');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [account, setAccount] = useState<UserAccount | null>(null);
  const [myProfile, setMyProfile] = useState<PublicProfile | null>(null);

  const [liveProfiles, setLiveProfiles] = useState<PublicProfile[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(true);

  const [selectedProfile, setSelectedProfile] = useState<PublicProfile | null>(null);
  const [profileModalView, setProfileModalView] = useState<'details' | 'qr'>('details');
  const [qrModalContact, setQrModalContact] = useState<SavedContact | null>(null);
  const [qrContactMode, setQrContactMode] = useState<QrShareMode>('link');
  const [qrModalCustomPayload, setQrModalCustomPayload] = useState<QrPayloadResult | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupFeedback, setLookupFeedback] = useState<{
    type: 'error' | 'info';
    text: string;
  } | null>(null);
  const [suggestedHandle, setSuggestedHandle] = useState('');

  const [cloudContacts, setCloudContacts] = useState<SavedContact[]>([]);
  const [cloudVaultLoading, setCloudVaultLoading] = useState(false);
  const [localContacts, setLocalContacts] = useState<SavedContact[]>(() =>
    typeof window !== 'undefined' ? readLocalVault() : []
  );

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    text: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const showToast = useCallback(
    (
      text: string,
      type: 'success' | 'error' = 'success',
      action?: { label: string; onClick: () => void }
    ) => {
      setToast({
        text,
        type,
        actionLabel: action?.label,
        onAction: action?.onClick,
      });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadDirectory = useCallback(async () => {
    setDirectoryLoading(true);
    try {
      const profiles = await fetchDiscoverableProfiles(30);
      setLiveProfiles(profiles);
    } catch (error) {
      console.error('Directory load error:', error);
    } finally {
      setDirectoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  // Deep-link lookup for permanent URLs: /?u=username
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const handleParam = params.get('u');
    if (!handleParam) return;
    const normalized = normalizeUsername(handleParam);
    if (!normalized) return;

    void (async () => {
      try {
        const found = await lookupPublicProfile(normalized);
        if (found) {
          setProfileModalView('details');
          setSelectedProfile(found);
          return;
        }
      } catch {
        // Fallback to sample lookup if sample handle
      }
      const sample = SAMPLE_DIRECTORY_PROFILES.find((p) => p.username === normalized);
      if (sample) {
        setProfileModalView('details');
        setSelectedProfile(sample);
      } else {
        setLookupFeedback({
          type: 'info',
          text: `@${normalized} has not been claimed yet.`,
        });
      }
    })();
  }, []);

  // Auth listener & account loader
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setAccount(null);
        setMyProfile(null);
        setCloudContacts([]);
        setCloudVaultLoading(false);
        return;
      }

      try {
        const userAcc = await ensureUserAccount(nextUser);
        setAccount(userAcc);
        if (userAcc.username) {
          const profile = await lookupPublicProfile(userAcc.username);
          setMyProfile(profile);
        } else {
          setMyProfile(null);
        }
      } catch (error) {
        showToast(extractReadableError(error, 'Could not load your account.'), 'error');
      }
    });

    return unsubscribe;
  }, [showToast]);

  // Live subscription for signed-in user's private contacts vault
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !account) return;
    setCloudVaultLoading(true);
    const unsubscribe = subscribeToVaultContacts(
      uid,
      (items) => {
        setCloudContacts(items);
        setCloudVaultLoading(false);
      },
      (err) => {
        setCloudVaultLoading(false);
        showToast(extractReadableError(err, 'Could not load contacts vault.'), 'error');
      }
    );
    return unsubscribe;
  }, [authReady, uid, account, showToast]);

  const { profiles: directoryProfiles, hasLiveProfiles } = useMemo(
    () => mergeDirectoryProfiles(liveProfiles, SAMPLE_DIRECTORY_PROFILES),
    [liveProfiles]
  );

  const activeContacts = user ? cloudContacts : localContacts;

  const savedHandles = useMemo(() => {
    const set = new Set<string>();
    for (const c of activeContacts) {
      if (c.linkedUsername) set.add(c.linkedUsername);
    }
    return set;
  }, [activeContacts]);

  const savedPhones = useMemo(() => {
    const set = new Set<string>();
    for (const c of activeContacts) {
      const normalized = normalizePhoneKey(c.phone);
      if (normalized) set.add(normalized);
    }
    return set;
  }, [activeContacts]);

  async function handleSignIn() {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google.');
    } catch (error) {
      const msg = extractReadableError(error, 'Sign-in cancelled or failed.');
      if (!msg.toLowerCase().includes('popup-closed')) {
        showToast(msg, 'error');
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
      showToast('Signed out.');
    } catch (error) {
      showToast(extractReadableError(error, 'Could not sign out.'), 'error');
    }
  }

  async function handleLookupHandle(handle: string) {
    setLookupBusy(true);
    setLookupFeedback(null);
    try {
      const liveFound = await lookupPublicProfile(handle);
      if (liveFound) {
        setProfileModalView('details');
        setSelectedProfile(liveFound);
        return;
      }

      const sampleFound = SAMPLE_DIRECTORY_PROFILES.find((p) => p.username === handle);
      if (sampleFound) {
        setProfileModalView('details');
        setSelectedProfile(sampleFound);
        return;
      }

      setLookupFeedback({
        type: 'info',
        text: `@${handle} is unclaimed and available.`,
      });
    } catch (error) {
      setLookupFeedback({
        type: 'error',
        text: extractReadableError(error, 'Could not look up that handle.'),
      });
    } finally {
      setLookupBusy(false);
    }
  }

  async function handleClaimProfile(handle: string, input: PublicProfileInput) {
    if (!user) return;
    const created = await claimUsernameAndCreateProfile(user.uid, handle, input);
    setMyProfile(created);
    setAccount((prev) =>
      prev ? { ...prev, username: handle, displayName: created.displayName } : prev
    );
    showToast(`Claimed @${handle} permanently!`);
    void loadDirectory();
  }

  async function handleUpdateProfile(handle: string, input: PublicProfileInput) {
    const updated = await updatePublicProfile(handle, input);
    setMyProfile(updated);
    showToast('Public contact card updated.');
    void loadDirectory();
  }

  async function handleReleaseProfile(handle: string) {
    if (!user) return;
    await releaseUsernameAndDeleteProfile(user.uid, handle);
    setMyProfile(null);
    setAccount((prev) => (prev ? { ...prev, username: '' } : prev));
    showToast(`Released @${handle}.`);
    void loadDirectory();
  }

  async function handleAddVaultContact(input: SavedContactInput) {
    const viewVaultAction =
      activeTab !== 'vault'
        ? {
            label: 'View Vault',
            onClick: () => {
              setSelectedProfile(null);
              setActiveTab('vault');
              setToast(null);
            },
          }
        : undefined;

    if (user) {
      await createVaultContact(user.uid, input);
      showToast('Contact saved to cloud vault.', 'success', viewVaultAction);
    } else {
      const next: SavedContact = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ownerId: 'local',
        ...input,
      };
      const updated = [...localContacts, next].sort((a, b) => a.name.localeCompare(b.name));
      setLocalContacts(updated);
      writeLocalVault(updated);
      showToast('Contact saved to My Vault.', 'success', viewVaultAction);
    }
  }

  async function handleUpdateVaultContact(id: string, input: SavedContactInput) {
    if (user) {
      await updateVaultContact(user.uid, id, input);
      showToast('Contact updated.');
    } else {
      const updated = localContacts
        .map((c) => (c.id === id ? { ...c, ...input } : c))
        .sort((a, b) => a.name.localeCompare(b.name));
      setLocalContacts(updated);
      writeLocalVault(updated);
      showToast('Contact updated locally.');
    }
  }

  async function handleDeleteVaultContact(id: string) {
    if (user) {
      await deleteVaultContact(user.uid, id);
      showToast('Contact removed from vault.');
    } else {
      const updated = localContacts.filter((c) => c.id !== id);
      setLocalContacts(updated);
      writeLocalVault(updated);
      showToast('Contact removed.');
    }
  }

  async function handleSaveProfileToVault(profile: PublicProfile) {
    await handleAddVaultContact({
      name: profile.displayName,
      phone: profile.publicPhone,
      email: profile.publicEmail,
      notes: profile.headline || profile.bio.slice(0, 120),
      linkedUsername: profile.username,
    });
  }

  async function handleImportLocalToCloud() {
    if (!user || localContacts.length === 0) return;
    const imported = await importLocalContactsToVault(user.uid, localContacts);
    setLocalContacts([]);
    writeLocalVault([]);
    showToast(`Imported ${imported} ${imported === 1 ? 'contact' : 'contacts'} to your cloud vault.`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-stone-950">
      <TopNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setLookupFeedback(null);
        }}
        user={user}
        claimedUsername={account?.username || myProfile?.username || ''}
        authReady={authReady}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-auto sm:top-20 sm:right-5 z-50 sm:max-w-sm bg-stone-950 text-white text-sm px-4 py-3 rounded-xl shadow-lg flex items-center justify-between sm:justify-start gap-3 animate-toast-in"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 animate-check-pop" aria-hidden="true" />
          )}
          <span className={toast.type === 'error' ? 'text-red-200 font-medium' : 'text-white'}>
            {toast.text}
          </span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={toast.onAction}
              className="text-blue-300 hover:text-blue-200 font-medium text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-stone-400 hover:text-white text-xs cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'explore' && (
          <DiscoverView
            profiles={directoryProfiles}
            hasLiveProfiles={hasLiveProfiles}
            loading={directoryLoading}
            onRefresh={loadDirectory}
            onLookupHandle={handleLookupHandle}
            lookupBusy={lookupBusy}
            lookupFeedback={lookupFeedback}
            onSelectProfile={(p, initialView = 'details') => {
              setProfileModalView(initialView);
              setSelectedProfile(p);
            }}
            onGoClaimHandle={(handle) => {
              if (handle) setSuggestedHandle(handle);
              setActiveTab('my-card');
            }}
            onOpenDirectories={(cat) => {
              setDirectoryCategory(cat);
              setActiveTab('directories');
            }}
            savedHandles={savedHandles}
            onOpenPhoneQr={(payload) => {
              setQrModalContact(null);
              setQrModalCustomPayload(payload);
            }}
          />
        )}

        {activeTab === 'directories' && (
          <DirectoriesView
            initialCategory={directoryCategory}
            savedPhones={savedPhones}
            onSaveDirectoryContact={handleAddVaultContact}
            onOpenPhoneQr={(payload) => {
              setQrModalContact(null);
              setQrModalCustomPayload(payload);
            }}
          />
        )}

        {activeTab === 'my-card' && (
          <MyHandleView
            user={user}
            authReady={authReady}
            authBusy={authBusy}
            onSignIn={handleSignIn}
            myProfile={myProfile}
            suggestedHandle={suggestedHandle}
            onClaimProfile={handleClaimProfile}
            onUpdateProfile={handleUpdateProfile}
            onReleaseProfile={handleReleaseProfile}
          />
        )}

        {activeTab === 'vault' && (
          <VaultView
            user={user}
            authBusy={authBusy}
            onSignIn={handleSignIn}
            contacts={activeContacts}
            loading={Boolean(user) && cloudVaultLoading}
            localPendingImportCount={user ? localContacts.length : 0}
            onImportLocalToCloud={handleImportLocalToCloud}
            onAddContact={handleAddVaultContact}
            onUpdateContact={handleUpdateVaultContact}
            onDeleteContact={handleDeleteVaultContact}
            onLookupLinkedHandle={async (handle) => {
              await handleLookupHandle(handle);
            }}
            onOpenContactQr={(contact) => {
              setQrModalCustomPayload(null);
              setQrContactMode(contact.linkedUsername ? 'link' : 'vcard');
              setQrModalContact(contact);
            }}
          />
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span>Contacts Manager · Permanent @username cards, public directories &amp; private vault</span>
          <span>Free forever · Open vCard &amp; QR standards</span>
        </div>
      </footer>

      <ProfileDetailModal
        profile={selectedProfile}
        initialView={profileModalView}
        onClose={() => setSelectedProfile(null)}
        onSaveToVault={handleSaveProfileToVault}
        isAlreadySaved={selectedProfile ? savedHandles.has(selectedProfile.username) : false}
      />

      <QrShareModal
        open={Boolean(qrModalCustomPayload || qrModalContact)}
        onClose={() => {
          setQrModalCustomPayload(null);
          setQrModalContact(null);
        }}
        payload={
          qrModalCustomPayload ||
          (qrModalContact
            ? buildSavedContactQrPayload(
                qrModalContact,
                qrContactMode,
                getAppBaseUrl()
              )
            : null)
        }
        canToggleMode={Boolean(qrModalContact?.linkedUsername)}
        mode={qrContactMode}
        onModeChange={setQrContactMode}
      />
    </div>
  );
};

export default App;

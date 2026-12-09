import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import type {
  PublicProfile,
  PublicProfileInput,
  SavedContact,
  SavedContactInput,
  UserAccount,
} from '../types/contacts';
import {
  SCHEMA_LIMITS,
  validatePublicProfileInput,
  validateSavedContactInput,
  validateUsername,
} from '../utils/validation';

export async function ensureUserAccount(user: User): Promise<UserAccount> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (existingSnap.exists()) {
    return existingSnap.data() as UserAccount;
  }

  const displayName = (user.displayName || user.email?.split('@')[0] || 'Member')
    .trim()
    .slice(0, SCHEMA_LIMITS.displayNameMax);
  const email = (user.email || 'user@example.com')
    .trim()
    .slice(0, SCHEMA_LIMITS.emailMax);

  const newAccount = {
    ownerId: user.uid,
    username: '',
    displayName,
    email,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, newAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return {
    ownerId: user.uid,
    username: '',
    displayName,
    email,
  };
}

export async function checkUsernameAvailability(
  rawHandle: string
): Promise<{ available: boolean; normalized: string; error?: string }> {
  const check = validateUsername(rawHandle);
  if (!check.valid) {
    return { available: false, normalized: check.normalized, error: check.error };
  }

  const path = `usernames/${check.normalized}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', check.normalized));
    return {
      available: !snap.exists(),
      normalized: check.normalized,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function lookupPublicProfile(rawHandle: string): Promise<PublicProfile | null> {
  const check = validateUsername(rawHandle);
  if (!check.valid) return null;

  const path = `public_profiles/${check.normalized}`;
  try {
    const snap = await getDoc(doc(db, 'public_profiles', check.normalized));
    if (!snap.exists()) return null;
    return snap.data() as PublicProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchDiscoverableProfiles(maxCount = 30): Promise<PublicProfile[]> {
  const path = 'public_profiles';
  try {
    const q = query(
      collection(db, 'public_profiles'),
      where('isDiscoverable', '==', true),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PublicProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function claimUsernameAndCreateProfile(
  uid: string,
  rawHandle: string,
  input: PublicProfileInput
): Promise<PublicProfile> {
  const handleCheck = validateUsername(rawHandle);
  if (!handleCheck.valid) {
    throw new Error(handleCheck.error || 'Invalid username.');
  }
  const profileCheck = validatePublicProfileInput(input);
  if (!profileCheck.valid) {
    throw new Error(profileCheck.errors[0]);
  }

  const handle = handleCheck.normalized;

  // Verify availability before committing atomic batch
  const availability = await checkUsernameAvailability(handle);
  if (!availability.available) {
    throw new Error(`@${handle} is already taken. Try a different handle.`);
  }

  const batch = writeBatch(db);
  const now = serverTimestamp();

  const usernameRef = doc(db, 'usernames', handle);
  const profileRef = doc(db, 'public_profiles', handle);
  const userRef = doc(db, 'users', uid);

  batch.set(usernameRef, {
    username: handle,
    ownerId: uid,
    createdAt: now,
  });

  const profilePayload = {
    username: handle,
    ownerId: uid,
    ...profileCheck.sanitized,
    createdAt: now,
    updatedAt: now,
  };
  batch.set(profileRef, profilePayload);

  batch.update(userRef, {
    username: handle,
    displayName: profileCheck.sanitized.displayName,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `usernames/${handle}`);
  }

  return {
    username: handle,
    ownerId: uid,
    ...profileCheck.sanitized,
  };
}

export async function updatePublicProfile(
  username: string,
  input: PublicProfileInput
): Promise<PublicProfile> {
  const profileCheck = validatePublicProfileInput(input);
  if (!profileCheck.valid) {
    throw new Error(profileCheck.errors[0]);
  }

  const path = `public_profiles/${username}`;
  const profileRef = doc(db, 'public_profiles', username);

  try {
    await updateDoc(profileRef, {
      ...profileCheck.sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  const snap = await getDoc(profileRef).catch((error) =>
    handleFirestoreError(error, OperationType.GET, path)
  );
  return snap.data() as PublicProfile;
}

export async function releaseUsernameAndDeleteProfile(
  uid: string,
  username: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'usernames', username));
  batch.delete(doc(db, 'public_profiles', username));
  batch.update(doc(db, 'users', uid), {
    username: '',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `usernames/${username}`);
  }
}

export function subscribeToVaultContacts(
  uid: string,
  onData: (contacts: SavedContact[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/contacts`;
  const q = query(
    collection(db, 'users', uid, 'contacts'),
    where('ownerId', '==', uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<SavedContact, 'id'>),
      }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function createVaultContact(
  uid: string,
  input: SavedContactInput
): Promise<SavedContact> {
  const check = validateSavedContactInput(input);
  if (!check.valid) {
    throw new Error(check.errors[0]);
  }

  const contactsCol = collection(db, 'users', uid, 'contacts');
  const newRef = doc(contactsCol);
  const path = `users/${uid}/contacts/${newRef.id}`;
  const now = serverTimestamp();

  const payload = {
    ownerId: uid,
    ...check.sanitized,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(newRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: newRef.id,
    ownerId: uid,
    ...check.sanitized,
  };
}

export async function updateVaultContact(
  uid: string,
  contactId: string,
  input: SavedContactInput
): Promise<void> {
  const check = validateSavedContactInput(input);
  if (!check.valid) {
    throw new Error(check.errors[0]);
  }

  const path = `users/${uid}/contacts/${contactId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'contacts', contactId), {
      ...check.sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVaultContact(uid: string, contactId: string): Promise<void> {
  const path = `users/${uid}/contacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'contacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importLocalContactsToVault(
  uid: string,
  localContacts: SavedContact[]
): Promise<number> {
  const batch = writeBatch(db);
  const contactsCol = collection(db, 'users', uid, 'contacts');
  let count = 0;

  for (const contact of localContacts.slice(0, 50)) {
    const check = validateSavedContactInput({
      name: contact.name,
      phone: contact.phone,
      email: contact.email,
      notes: contact.notes,
      linkedUsername: contact.linkedUsername,
    });
    if (!check.valid) continue;

    const newRef = doc(contactsCol);
    const now = serverTimestamp();
    batch.set(newRef, {
      ownerId: uid,
      ...check.sanitized,
      createdAt: now,
      updatedAt: now,
    });
    count++;
  }

  if (count === 0) return 0;

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/contacts`);
  }
  return count;
}

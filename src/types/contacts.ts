export interface PublicProfile {
  username: string;
  ownerId: string;
  displayName: string;
  headline: string;
  bio: string;
  publicEmail: string;
  publicPhone: string;
  website: string;
  location: string;
  isDiscoverable: boolean;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicProfileInput {
  displayName: string;
  headline: string;
  bio: string;
  publicEmail: string;
  publicPhone: string;
  website: string;
  location: string;
  isDiscoverable: boolean;
}

export interface UserAccount {
  ownerId: string;
  username: string;
  displayName: string;
  email: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedContact {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  linkedUsername: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedContactInput {
  name: string;
  phone: string;
  email: string;
  notes: string;
  linkedUsername: string;
}

export type ActiveTab = 'discover' | 'my-handle' | 'vault' | 'free-tier';

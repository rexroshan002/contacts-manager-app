import type { PublicProfile, PublicProfileInput, SavedContactInput } from '../types/contacts';

/**
 * Verbatim schema limits synchronized with firebase-blueprint.json and firestore.rules.
 */
export const SCHEMA_LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  usernamePattern: /^[a-z0-9][a-z0-9_-]{2,29}$/,
  displayNameMin: 2,
  displayNameMax: 80,
  headlineMax: 120,
  bioMax: 300,
  emailMax: 120,
  phoneMax: 40,
  websiteMax: 200,
  locationMax: 80,
  contactNameMin: 2,
  contactNameMax: 80,
  notesMax: 300,
} as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

export function validateUsername(raw: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = normalizeUsername(raw);
  if (normalized.length < SCHEMA_LIMITS.usernameMin) {
    return {
      valid: false,
      normalized,
      error: `Username must be at least ${SCHEMA_LIMITS.usernameMin} characters.`,
    };
  }
  if (normalized.length > SCHEMA_LIMITS.usernameMax) {
    return {
      valid: false,
      normalized,
      error: `Username must be at most ${SCHEMA_LIMITS.usernameMax} characters.`,
    };
  }
  if (!SCHEMA_LIMITS.usernamePattern.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Start with a letter or number; use only lowercase letters, numbers, hyphens, or underscores.',
    };
  }
  return { valid: true, normalized };
}

export function normalizeWebsiteUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed.slice(0, SCHEMA_LIMITS.websiteMax);
  return `https://${trimmed}`.slice(0, SCHEMA_LIMITS.websiteMax);
}

export function validatePublicProfileInput(input: PublicProfileInput): {
  valid: boolean;
  errors: string[];
  sanitized: PublicProfileInput;
} {
  const errors: string[] = [];
  const sanitized: PublicProfileInput = {
    displayName: input.displayName.trim().slice(0, SCHEMA_LIMITS.displayNameMax),
    headline: input.headline.trim().slice(0, SCHEMA_LIMITS.headlineMax),
    bio: input.bio.trim().slice(0, SCHEMA_LIMITS.bioMax),
    publicEmail: input.publicEmail.trim().slice(0, SCHEMA_LIMITS.emailMax),
    publicPhone: input.publicPhone.trim().slice(0, SCHEMA_LIMITS.phoneMax),
    website: normalizeWebsiteUrl(input.website),
    location: input.location.trim().slice(0, SCHEMA_LIMITS.locationMax),
    isDiscoverable: Boolean(input.isDiscoverable),
  };

  if (sanitized.displayName.length < SCHEMA_LIMITS.displayNameMin) {
    errors.push(`Display name must be at least ${SCHEMA_LIMITS.displayNameMin} characters.`);
  }

  if (sanitized.publicEmail && !EMAIL_REGEX.test(sanitized.publicEmail)) {
    errors.push('Public email must be a valid email address.');
  }

  if (sanitized.website) {
    try {
      const parsed = new URL(sanitized.website);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.push('Website URL must start with http:// or https://.');
      }
    } catch {
      errors.push('Website must be a valid URL.');
    }
  }

  return { valid: errors.length === 0, errors, sanitized };
}

export function validateSavedContactInput(input: SavedContactInput): {
  valid: boolean;
  errors: string[];
  sanitized: SavedContactInput;
} {
  const errors: string[] = [];
  const normalizedLinked = input.linkedUsername.trim()
    ? normalizeUsername(input.linkedUsername)
    : '';

  const sanitized: SavedContactInput = {
    name: input.name.trim().slice(0, SCHEMA_LIMITS.contactNameMax),
    phone: input.phone.trim().slice(0, SCHEMA_LIMITS.phoneMax),
    email: input.email.trim().slice(0, SCHEMA_LIMITS.emailMax),
    notes: input.notes.trim().slice(0, SCHEMA_LIMITS.notesMax),
    linkedUsername: normalizedLinked.slice(0, SCHEMA_LIMITS.usernameMax),
  };

  if (sanitized.name.length < SCHEMA_LIMITS.contactNameMin) {
    errors.push(`Name must be at least ${SCHEMA_LIMITS.contactNameMin} characters.`);
  }

  if (!sanitized.phone && !sanitized.email && !sanitized.linkedUsername) {
    errors.push('Provide at least a phone number, email address, or @username.');
  }

  if (sanitized.email && !EMAIL_REGEX.test(sanitized.email)) {
    errors.push('Please enter a valid email address.');
  }

  if (sanitized.linkedUsername && !SCHEMA_LIMITS.usernamePattern.test(sanitized.linkedUsername)) {
    errors.push('Linked @username must be 3–30 lowercase letters, numbers, hyphens, or underscores.');
  }

  return { valid: errors.length === 0, errors, sanitized };
}

export function filterPublicProfiles(profiles: PublicProfile[], queryText: string): PublicProfile[] {
  const q = queryText.trim().toLowerCase().replace(/^@+/, '');
  if (!q) return profiles;
  return profiles.filter((p) => {
    const haystack = [
      p.username,
      p.displayName,
      p.headline,
      p.location,
      p.bio,
      p.publicEmail,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function mergeDirectoryProfiles(
  liveProfiles: PublicProfile[],
  sampleProfiles: PublicProfile[]
): { profiles: PublicProfile[]; hasLiveProfiles: boolean } {
  const seen = new Set<string>();
  const merged: PublicProfile[] = [];

  for (const profile of liveProfiles) {
    if (!seen.has(profile.username)) {
      seen.add(profile.username);
      merged.push(profile);
    }
  }

  // Only include sample examples that do not collide with real claimed usernames
  if (merged.length < 3) {
    for (const sample of sampleProfiles) {
      if (!seen.has(sample.username)) {
        seen.add(sample.username);
        merged.push(sample);
      }
    }
  }

  return {
    profiles: merged,
    hasLiveProfiles: liveProfiles.length > 0,
  };
}

export function normalizePhoneKey(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function getHandleInlineHint(raw: string): {
  tone: 'idle' | 'valid' | 'warning';
  normalized: string;
  text: string;
} {
  const normalized = normalizeUsername(raw);
  if (!normalized) {
    return {
      tone: 'idle',
      normalized: '',
      text: '3–30 characters: lowercase letters, numbers, hyphens, or underscores.',
    };
  }
  const check = validateUsername(normalized);
  if (check.valid) {
    return {
      tone: 'valid',
      normalized,
      text: `Ready to check @${normalized}`,
    };
  }
  return {
    tone: 'warning',
    normalized,
    text: check.error || 'Choose 3–30 lowercase letters, numbers, hyphens, or underscores.',
  };
}

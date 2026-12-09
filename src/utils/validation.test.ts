import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeUsername,
  validateUsername,
  validatePublicProfileInput,
  validateSavedContactInput,
  filterPublicProfiles,
  mergeDirectoryProfiles,
  normalizePhoneKey,
  getHandleInlineHint,
} from './validation';
import {
  buildProfileVCard,
  buildHandleShareUrl,
  getAppBaseUrl,
  getInitials,
} from './vcard';
import type { PublicProfile } from '../types/contacts';

test('normalizeUsername strips leading @ and lowercases input', () => {
  assert.equal(normalizeUsername('  @Alex_Rivera '), 'alex_rivera');
  assert.equal(normalizeUsername('@@sarah-chen'), 'sarah-chen');
});

test('validateUsername enforces blueprint min/max length and regex', () => {
  assert.equal(validateUsername('ab').valid, false);
  assert.equal(validateUsername('_invalid').valid, false);
  assert.equal(validateUsername('bad!handle').valid, false);
  assert.equal(validateUsername('a'.repeat(31)).valid, false);

  const ok = validateUsername('@Alex_Dev-01');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, 'alex_dev-01');
});

test('validatePublicProfileInput truncates and validates optional email/url', () => {
  const invalid = validatePublicProfileInput({
    displayName: 'A',
    headline: 'Engineer',
    bio: '',
    publicEmail: 'not-an-email',
    publicPhone: '',
    website: '',
    location: '',
    isDiscoverable: true,
  });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.errors.length, 2);

  const valid = validatePublicProfileInput({
    displayName: '  Alex Rivera  ',
    headline: 'Systems Designer',
    bio: 'Always open for product collaborations.',
    publicEmail: 'alex@example.com',
    publicPhone: '+1 555-019-2834',
    website: 'alexrivera.dev',
    location: 'Seattle, WA',
    isDiscoverable: true,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.sanitized.website, 'https://alexrivera.dev');
});

test('validateSavedContactInput requires name and at least one contact method', () => {
  const emptyMethod = validateSavedContactInput({
    name: 'Maya Lin',
    phone: '',
    email: '',
    notes: '',
    linkedUsername: '',
  });
  assert.equal(emptyMethod.valid, false);

  const validViaHandle = validateSavedContactInput({
    name: 'Maya Lin',
    phone: '',
    email: '',
    notes: 'Met at conference',
    linkedUsername: '@mayalin',
  });
  assert.equal(validViaHandle.valid, true);
  assert.equal(validViaHandle.sanitized.linkedUsername, 'mayalin');
});

test('filterPublicProfiles and mergeDirectoryProfiles prioritize live profiles without duplicates', () => {
  const live: PublicProfile[] = [
    {
      username: 'alexrivera',
      ownerId: 'uid_real',
      displayName: 'Alex Real',
      headline: 'Live Profile',
      bio: '',
      publicEmail: 'real@example.com',
      publicPhone: '',
      website: '',
      location: 'Austin',
      isDiscoverable: true,
    },
  ];
  const samples: PublicProfile[] = [
    {
      username: 'alexrivera',
      ownerId: 'sample',
      displayName: 'Alex Sample',
      headline: 'Sample Profile',
      bio: '',
      publicEmail: 'sample@example.com',
      publicPhone: '',
      website: '',
      location: 'Seattle',
      isDiscoverable: true,
      isSample: true,
    },
    {
      username: 'sarahchen',
      ownerId: 'sample',
      displayName: 'Sarah Chen',
      headline: 'Product Architect',
      bio: '',
      publicEmail: 'sarah@example.com',
      publicPhone: '',
      website: '',
      location: 'Toronto',
      isDiscoverable: true,
      isSample: true,
    },
  ];

  const merged = mergeDirectoryProfiles(live, samples);
  assert.equal(merged.hasLiveProfiles, true);
  assert.equal(merged.profiles.length, 2);
  assert.equal(merged.profiles[0].displayName, 'Alex Real');

  const filtered = filterPublicProfiles(merged.profiles, '@sarah');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].username, 'sarahchen');
});

test('vCard builder and share URL produce valid RFC 6350 output', () => {
  const vcf = buildProfileVCard(
    {
      username: 'alexrivera',
      ownerId: 'u1',
      displayName: 'Alex Rivera',
      headline: 'Engineer',
      bio: 'Hello, world',
      publicEmail: 'alex@example.com',
      publicPhone: '+1 555-019-2834',
      website: 'https://alex.dev',
      location: 'Seattle',
      isDiscoverable: true,
    },
    'https://contacts.example.com'
  );
  assert.match(vcf, /BEGIN:VCARD/);
  assert.match(vcf, /FN:Alex Rivera/);
  assert.match(vcf, /NICKNAME:@alexrivera/);
  assert.match(vcf, /EMAIL;TYPE=INTERNET:alex@example.com/);
  assert.match(vcf, /END:VCARD/);
  assert.equal(
    buildHandleShareUrl('alexrivera', 'https://contacts.example.com/'),
    'https://contacts.example.com/?u=alexrivera'
  );
  assert.equal(
    buildHandleShareUrl(
      'alexrivera',
      'https://roshan.github.io/contacts-manager/index.html?u=someone#top'
    ),
    'https://roshan.github.io/contacts-manager/?u=alexrivera'
  );
  assert.equal(
    getAppBaseUrl('https://roshan.github.io/contacts-manager/'),
    'https://roshan.github.io/contacts-manager'
  );
  assert.equal(getInitials('Alex Rivera'), 'AR');
});

test('normalizePhoneKey and getHandleInlineHint support persistent save checks and instant handle guidance', () => {
  assert.equal(normalizePhoneKey('1-800-222-1222'), '18002221222');
  assert.equal(normalizePhoneKey('+1 (555) 019-2834'), '+15550192834');
  assert.equal(getHandleInlineHint('').tone, 'idle');
  assert.equal(getHandleInlineHint('ab').tone, 'warning');
  assert.equal(getHandleInlineHint('@Alex_Dev').tone, 'valid');
  assert.equal(getHandleInlineHint('@Alex_Dev').normalized, 'alex_dev');
});

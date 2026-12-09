import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProfileQrPayload,
  buildSavedContactQrPayload,
  buildPhoneEntryQrPayload,
  filterEmergencyNumbers,
  filterPublicNumbers,
  filterTelephoneDirectories,
} from './qrPayload';
import {
  EMERGENCY_NUMBERS,
  PUBLIC_NUMBERS,
  TELEPHONE_DIRECTORIES,
} from '../data/publicDirectories';
import type { PublicProfile, SavedContact } from '../types/contacts';

const sampleProfile: PublicProfile = {
  username: 'alexrivera',
  ownerId: 'uid_1',
  displayName: 'Alex Rivera',
  headline: 'Designer',
  bio: 'Hello',
  publicEmail: 'alex@example.com',
  publicPhone: '+1 555-019-2834',
  website: 'https://alex.dev',
  location: 'Seattle, WA',
  isDiscoverable: true,
};

test('buildProfileQrPayload generates permanent @username URL and vCard modes', () => {
  const linkQr = buildProfileQrPayload(sampleProfile, 'link', 'https://contacts.app');
  assert.equal(linkQr.content, 'https://contacts.app/?u=alexrivera');
  assert.equal(linkQr.filename, 'alexrivera-link-qr.png');

  const vcardQr = buildProfileQrPayload(sampleProfile, 'vcard', 'https://contacts.app');
  assert.match(vcardQr.content, /BEGIN:VCARD/);
  assert.match(vcardQr.content, /NICKNAME:@alexrivera/);
  assert.equal(vcardQr.filename, 'alexrivera-vcard-qr.png');
});

test('buildSavedContactQrPayload supports linked @username link or vCard fallback', () => {
  const linked: SavedContact = {
    id: 'c1',
    ownerId: 'u1',
    name: 'Sarah Chen',
    phone: '+1 555-014-9821',
    email: 'sarah@example.com',
    notes: '',
    linkedUsername: 'sarahchen',
  };
  const linkQr = buildSavedContactQrPayload(linked, 'link', 'https://contacts.app');
  assert.equal(linkQr.content, 'https://contacts.app/?u=sarahchen');

  const unlinked: SavedContact = { ...linked, linkedUsername: '' };
  const fallbackQr = buildSavedContactQrPayload(unlinked, 'link', 'https://contacts.app');
  assert.match(fallbackQr.content, /BEGIN:VCARD/);
  assert.match(fallbackQr.content, /FN:Sarah Chen/);
});

test('buildPhoneEntryQrPayload strips formatting into clean tel: URI', () => {
  const qr = buildPhoneEntryQrPayload('Poison Control Center', 'United States', '1-800-222-1222');
  assert.equal(qr.content, 'tel:18002221222');
  assert.equal(qr.filename, 'poison-control-center-dial-qr.png');
});

test('directory filters accurately narrow emergency, public, and telephone directories by region and query', () => {
  const inEmergency = filterEmergencyNumbers(EMERGENCY_NUMBERS, 'IN', '');
  assert.ok(inEmergency.length >= 3);
  assert.ok(inEmergency.every((e) => e.region === 'IN'));
  assert.ok(inEmergency.some((e) => e.number === '112'));

  const ukHealth = filterPublicNumbers(PUBLIC_NUMBERS, 'UK', 'nhs');
  assert.equal(ukHealth.length, 1);
  assert.equal(ukHealth[0].number, '111');

  const usGov = filterTelephoneDirectories(TELEPHONE_DIRECTORIES, 'US', 'federal');
  assert.equal(usGov.length, 1);
  assert.equal(usGov[0].number, '1-844-872-4681');
});

import type { PublicProfile, SavedContact } from '../types/contacts';
import type {
  DirectoryRegion,
  EmergencyNumberEntry,
  PublicNumberEntry,
  TelephoneDirectoryEntry,
} from '../data/publicDirectories';
import { buildContactVCard, buildHandleShareUrl, buildProfileVCard } from './vcard';

export type QrShareMode = 'link' | 'vcard';

export interface QrPayloadResult {
  title: string;
  subtitle: string;
  content: string;
  filename: string;
  caption: string;
}

export function buildProfileQrPayload(
  profile: PublicProfile,
  mode: QrShareMode,
  origin: string
): QrPayloadResult {
  if (mode === 'vcard') {
    return {
      title: profile.displayName,
      subtitle: `@${profile.username}`,
      content: buildProfileVCard(profile, origin),
      filename: `${profile.username}-vcard-qr.png`,
      caption: 'Scan with any phone camera to add this contact directly.',
    };
  }

  const shareUrl = buildHandleShareUrl(profile.username, origin);
  return {
    title: profile.displayName,
    subtitle: `@${profile.username}`,
    content: shareUrl,
    filename: `${profile.username}-link-qr.png`,
    caption: 'Scan to open this permanent @username contact card anytime.',
  };
}

export function buildSavedContactQrPayload(
  contact: SavedContact,
  mode: QrShareMode,
  origin: string
): QrPayloadResult {
  if (mode === 'link' && contact.linkedUsername) {
    const shareUrl = buildHandleShareUrl(contact.linkedUsername, origin);
    return {
      title: contact.name,
      subtitle: `@${contact.linkedUsername}`,
      content: shareUrl,
      filename: `${contact.linkedUsername}-link-qr.png`,
      caption: 'Scan to open the linked permanent @username card.',
    };
  }

  const safeSlug = contact.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'contact';
  return {
    title: contact.name,
    subtitle: contact.linkedUsername ? `@${contact.linkedUsername}` : contact.phone || contact.email,
    content: buildContactVCard(contact),
    filename: `${safeSlug}-contact-qr.png`,
    caption: 'Scan with any phone camera to save this contact card.',
  };
}

export function buildPhoneEntryQrPayload(
  title: string,
  subtitle: string,
  phone: string
): QrPayloadResult {
  const dialable = phone.replace(/[^\d+]/g, '');
  const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'number';
  return {
    title,
    subtitle,
    content: `tel:${dialable}`,
    filename: `${safeSlug}-dial-qr.png`,
    caption: `Scan with a phone camera to dial ${phone}.`,
  };
}

export function filterByRegionAndQuery<
  T extends { region: Exclude<DirectoryRegion, 'ALL'> }
>(items: T[], region: DirectoryRegion, queryText: string, fields: (item: T) => string[]): T[] {
  const q = queryText.trim().toLowerCase();
  return items.filter((item) => {
    if (region !== 'ALL' && item.region !== region) return false;
    if (!q) return true;
    return fields(item).join(' ').toLowerCase().includes(q);
  });
}

export function filterEmergencyNumbers(
  items: EmergencyNumberEntry[],
  region: DirectoryRegion,
  queryText: string
): EmergencyNumberEntry[] {
  return filterByRegionAndQuery(items, region, queryText, (e) => [
    e.service,
    e.number,
    e.regionLabel,
    e.category,
    e.description,
  ]);
}

export function filterPublicNumbers(
  items: PublicNumberEntry[],
  region: DirectoryRegion,
  queryText: string
): PublicNumberEntry[] {
  return filterByRegionAndQuery(items, region, queryText, (p) => [
    p.name,
    p.number,
    p.regionLabel,
    p.category,
    p.description,
  ]);
}

export function filterTelephoneDirectories(
  items: TelephoneDirectoryEntry[],
  region: DirectoryRegion,
  queryText: string
): TelephoneDirectoryEntry[] {
  return filterByRegionAndQuery(items, region, queryText, (d) => [
    d.organization,
    d.department,
    d.number,
    d.regionLabel,
    d.city,
    d.category,
  ]);
}

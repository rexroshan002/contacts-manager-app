import type { PublicProfile, SavedContact } from '../types/contacts';

function escapeVCardValue(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildProfileVCard(profile: PublicProfile, originUrl?: string): string {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCardValue(profile.displayName)}`,
    `NICKNAME:@${escapeVCardValue(profile.username)}`,
  ];

  if (profile.headline) {
    lines.push(`TITLE:${escapeVCardValue(profile.headline)}`);
  }
  if (profile.publicPhone) {
    lines.push(`TEL;TYPE=CELL:${escapeVCardValue(profile.publicPhone)}`);
  }
  if (profile.publicEmail) {
    lines.push(`EMAIL;TYPE=INTERNET:${escapeVCardValue(profile.publicEmail)}`);
  }
  if (profile.website) {
    lines.push(`URL:${escapeVCardValue(profile.website)}`);
  } else if (originUrl) {
    lines.push(`URL:${escapeVCardValue(buildHandleShareUrl(profile.username, originUrl))}`);
  }
  if (profile.location) {
    lines.push(`ADR;TYPE=HOME:;;${escapeVCardValue(profile.location)};;;;`);
  }
  if (profile.bio) {
    lines.push(`NOTE:${escapeVCardValue(profile.bio)}`);
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function buildContactVCard(contact: SavedContact): string {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCardValue(contact.name)}`,
  ];

  if (contact.linkedUsername) {
    lines.push(`NICKNAME:@${escapeVCardValue(contact.linkedUsername)}`);
  }
  if (contact.phone) {
    lines.push(`TEL;TYPE=CELL:${escapeVCardValue(contact.phone)}`);
  }
  if (contact.email) {
    lines.push(`EMAIL;TYPE=INTERNET:${escapeVCardValue(contact.email)}`);
  }
  if (contact.notes) {
    lines.push(`NOTE:${escapeVCardValue(contact.notes)}`);
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function getAppBaseUrl(currentHref?: string): string {
  const raw =
    currentHref ?? (typeof window !== 'undefined' ? window.location.href : '');
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    const dirPath = parsed.pathname
      .replace(/\/index\.html$/i, '')
      .replace(/\/+$/, '');
    return `${parsed.origin}${dirPath}`;
  } catch {
    return raw.split(/[?#]/)[0].replace(/\/index\.html$/i, '').replace(/\/+$/, '');
  }
}

export function buildHandleShareUrl(username: string, baseUrl: string): string {
  const cleanBase = getAppBaseUrl(baseUrl);
  return `${cleanBase}/?u=${encodeURIComponent(username)}`;
}

export function downloadVCard(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.vcf') ? filename : `${filename}.vcf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

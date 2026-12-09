import type { PublicProfile } from '../types/contacts';

/**
 * Deterministic showcase profiles displayed only as examples when the live
 * Firestore directory has fewer than 3 claimed profiles. Never written to Firestore.
 */
export const SAMPLE_DIRECTORY_PROFILES: PublicProfile[] = [
  {
    username: 'alexrivera',
    ownerId: 'sample-alex',
    displayName: 'Alex Rivera',
    headline: 'Staff Systems Designer · Open Hardware',
    bio: 'Building durable civic tools and open directories. Reach out for design reviews or speaking.',
    publicEmail: 'alex.rivera@example.com',
    publicPhone: '+1 (555) 019-2834',
    website: 'https://alexrivera.example.com',
    location: 'Seattle, WA',
    isDiscoverable: true,
    isSample: true,
  },
  {
    username: 'sarahchen',
    ownerId: 'sample-sarah',
    displayName: 'Sarah Chen',
    headline: 'Founder & Frontend Architect',
    bio: 'Always reachable at @sarahchen even when phone numbers or jobs change.',
    publicEmail: 'sarah.chen@example.com',
    publicPhone: '+1 (555) 014-9821',
    website: 'https://sarahchen.example.com',
    location: 'Toronto, Canada',
    isDiscoverable: true,
    isSample: true,
  },
  {
    username: 'marcusvance',
    ownerId: 'sample-marcus',
    displayName: 'Marcus Vance',
    headline: 'Independent Documentary Photographer',
    bio: 'Available for editorial commissions across Europe and North America.',
    publicEmail: 'marcus.vance@example.com',
    publicPhone: '+44 20 7946 0432',
    website: 'https://marcusvance.example.com',
    location: 'London, UK',
    isDiscoverable: true,
    isSample: true,
  },
  {
    username: 'priyanair',
    ownerId: 'sample-priya',
    displayName: 'Priya Nair',
    headline: 'Climate Data Researcher',
    bio: 'Sharing open atmospheric datasets and mentoring early-career engineers.',
    publicEmail: 'priya.nair@example.com',
    publicPhone: '+91 98201 00412',
    website: 'https://priyanair.example.com',
    location: 'Bengaluru, India',
    isDiscoverable: true,
    isSample: true,
  },
];

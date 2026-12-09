export type DirectoryRegion =
  | 'ALL'
  | 'US'
  | 'UK'
  | 'IN'
  | 'CA'
  | 'EU'
  | 'AU';

export interface RegionOption {
  code: DirectoryRegion;
  label: string;
}

export const DIRECTORY_REGIONS: RegionOption[] = [
  { code: 'ALL', label: 'All Regions' },
  { code: 'US', label: 'United States' },
  { code: 'UK', label: 'United Kingdom' },
  { code: 'IN', label: 'India' },
  { code: 'CA', label: 'Canada' },
  { code: 'EU', label: 'European Union' },
  { code: 'AU', label: 'Australia' },
];

export interface EmergencyNumberEntry {
  id: string;
  service: string;
  number: string;
  region: Exclude<DirectoryRegion, 'ALL'>;
  regionLabel: string;
  category: 'All-in-One' | 'Police' | 'Medical' | 'Fire' | 'Crisis';
  availability: string;
  description: string;
}

export interface PublicNumberEntry {
  id: string;
  name: string;
  number: string;
  region: Exclude<DirectoryRegion, 'ALL'>;
  regionLabel: string;
  category: 'Civic & City' | 'Health Advice' | 'Consumer & Fraud' | 'Transit & Road' | 'Utilities';
  hours: string;
  description: string;
  website?: string;
}

export interface TelephoneDirectoryEntry {
  id: string;
  organization: string;
  department: string;
  number: string;
  region: Exclude<DirectoryRegion, 'ALL'>;
  regionLabel: string;
  city: string;
  category: 'Government' | 'Healthcare' | 'Utilities' | 'Transport' | 'Community';
  hours: string;
  website?: string;
}

export const EMERGENCY_NUMBERS: EmergencyNumberEntry[] = [
  {
    id: 'em-us-911',
    service: 'Emergency Police, Fire & Ambulance',
    number: '911',
    region: 'US',
    regionLabel: 'United States',
    category: 'All-in-One',
    availability: '24/7 · Toll-free',
    description: 'Immediate life-safety dispatch for police, fire, and emergency medical services.',
  },
  {
    id: 'em-us-988',
    service: 'Suicide & Crisis Lifeline',
    number: '988',
    region: 'US',
    regionLabel: 'United States',
    category: 'Crisis',
    availability: '24/7 · Call or Text',
    description: 'Free, confidential mental health and crisis support nationwide.',
  },
  {
    id: 'em-us-poison',
    service: 'Poison Control Center',
    number: '1-800-222-1222',
    region: 'US',
    regionLabel: 'United States',
    category: 'Medical',
    availability: '24/7 · Toll-free',
    description: 'Direct access to toxicology specialists for poisoning emergencies.',
  },
  {
    id: 'em-uk-999',
    service: 'UK Emergency Services',
    number: '999',
    region: 'UK',
    regionLabel: 'United Kingdom',
    category: 'All-in-One',
    availability: '24/7 · Free',
    description: 'Police, ambulance, fire brigade, and coastguard emergency response.',
  },
  {
    id: 'em-in-112',
    service: 'National Emergency Response',
    number: '112',
    region: 'IN',
    regionLabel: 'India',
    category: 'All-in-One',
    availability: '24/7 · Pan-India',
    description: 'Single pan-India emergency helpline connecting police, fire, and ambulance.',
  },
  {
    id: 'em-in-108',
    service: 'Emergency Ambulance Service',
    number: '108',
    region: 'IN',
    regionLabel: 'India',
    category: 'Medical',
    availability: '24/7 · Free',
    description: 'Dedicated medical, trauma, and disaster ambulance dispatch across India.',
  },
  {
    id: 'em-in-100',
    service: 'Police Control Room',
    number: '100',
    region: 'IN',
    regionLabel: 'India',
    category: 'Police',
    availability: '24/7 · Free',
    description: 'Direct law enforcement emergency dispatch.',
  },
  {
    id: 'em-in-101',
    service: 'Fire & Rescue Helpline',
    number: '101',
    region: 'IN',
    regionLabel: 'India',
    category: 'Fire',
    availability: '24/7 · Free',
    description: 'Emergency fire station response and rescue operations.',
  },
  {
    id: 'em-eu-112',
    service: 'European Emergency Number',
    number: '112',
    region: 'EU',
    regionLabel: 'European Union',
    category: 'All-in-One',
    availability: '24/7 · Free across EU',
    description: 'Universal emergency dispatch valid from any landline or mobile across all EU states.',
  },
  {
    id: 'em-ca-911',
    service: 'Canada Emergency Services',
    number: '911',
    region: 'CA',
    regionLabel: 'Canada',
    category: 'All-in-One',
    availability: '24/7 · Free',
    description: 'Immediate dispatch for police, fire, and paramedic services.',
  },
  {
    id: 'em-ca-988',
    service: 'Suicide Crisis Helpline',
    number: '988',
    region: 'CA',
    regionLabel: 'Canada',
    category: 'Crisis',
    availability: '24/7 · Call or Text',
    description: 'National bilingual crisis support available across Canada.',
  },
  {
    id: 'em-au-000',
    service: 'Triple Zero Emergency',
    number: '000',
    region: 'AU',
    regionLabel: 'Australia',
    category: 'All-in-One',
    availability: '24/7 · Free',
    description: 'Primary Australian emergency line for police, fire, and ambulance.',
  },
];

export const PUBLIC_NUMBERS: PublicNumberEntry[] = [
  {
    id: 'pub-us-311',
    name: 'Municipal Non-Emergency Services',
    number: '311',
    region: 'US',
    regionLabel: 'United States',
    category: 'Civic & City',
    hours: '24/7 in major cities',
    description: 'Report street repairs, water leaks, sanitation issues, and local civic questions.',
  },
  {
    id: 'pub-us-211',
    name: 'Community & Essential Resources',
    number: '211',
    region: 'US',
    regionLabel: 'United States',
    category: 'Civic & City',
    hours: '24/7 · Confidential',
    description: 'Connects residents with housing assistance, food banks, and disaster relief.',
  },
  {
    id: 'pub-us-511',
    name: 'Traffic & Travel Information',
    number: '511',
    region: 'US',
    regionLabel: 'United States',
    category: 'Transit & Road',
    hours: '24/7 Automated',
    description: 'Real-time highway conditions, road closures, and regional public transit alerts.',
  },
  {
    id: 'pub-us-811',
    name: 'Call Before You Dig (Utility Locate)',
    number: '811',
    region: 'US',
    regionLabel: 'United States',
    category: 'Utilities',
    hours: '24/7 · Free',
    description: 'Request free underground gas, electric, and water line marking before excavating.',
  },
  {
    id: 'pub-uk-111',
    name: 'NHS Non-Emergency Medical Advice',
    number: '111',
    region: 'UK',
    regionLabel: 'United Kingdom',
    category: 'Health Advice',
    hours: '24/7 · Free',
    description: 'Urgent medical guidance when it is not a life-threatening 999 emergency.',
    website: 'https://111.nhs.uk',
  },
  {
    id: 'pub-uk-101',
    name: 'UK Police Non-Emergency',
    number: '101',
    region: 'UK',
    regionLabel: 'United Kingdom',
    category: 'Civic & City',
    hours: '24/7',
    description: 'Report non-urgent incidents, lost property, or speak with local officers.',
  },
  {
    id: 'pub-uk-105',
    name: 'Power Cut & Grid Helpline',
    number: '105',
    region: 'UK',
    regionLabel: 'United Kingdom',
    category: 'Utilities',
    hours: '24/7 · Free',
    description: 'Connects directly to your local electricity network operator during outages.',
  },
  {
    id: 'pub-in-1930',
    name: 'National Cybercrime Helpline',
    number: '1930',
    region: 'IN',
    regionLabel: 'India',
    category: 'Consumer & Fraud',
    hours: '24/7',
    description: 'Immediate reporting for online financial fraud and unauthorized digital transactions.',
    website: 'https://cybercrime.gov.in',
  },
  {
    id: 'pub-in-139',
    name: 'Indian Railways Inquiry & Assistance',
    number: '139',
    region: 'IN',
    regionLabel: 'India',
    category: 'Transit & Road',
    hours: '24/7 · Integrated',
    description: 'PNR status, train schedules, security assistance, and passenger support.',
  },
  {
    id: 'pub-in-1915',
    name: 'National Consumer Helpline',
    number: '1915',
    region: 'IN',
    regionLabel: 'India',
    category: 'Consumer & Fraud',
    hours: '8:00 AM – 8:00 PM',
    description: 'Consumer grievance advice and complaint registration across India.',
  },
  {
    id: 'pub-ca-811',
    name: 'HealthLink Nurse Advice Line',
    number: '811',
    region: 'CA',
    regionLabel: 'Canada',
    category: 'Health Advice',
    hours: '24/7 · Free',
    description: 'Speak with a registered nurse for non-emergency health questions.',
  },
  {
    id: 'pub-eu-116117',
    name: 'Non-Emergency Medical On-Call',
    number: '116 117',
    region: 'EU',
    regionLabel: 'European Union',
    category: 'Health Advice',
    hours: 'Evenings & Weekends',
    description: 'After-hours medical consultation across participating European Union member states.',
  },
  {
    id: 'pub-au-131444',
    name: 'Police Assistance Line',
    number: '131 444',
    region: 'AU',
    regionLabel: 'Australia',
    category: 'Civic & City',
    hours: '24/7',
    description: 'Non-urgent police reporting and general law enforcement inquiries.',
  },
];

export const TELEPHONE_DIRECTORIES: TelephoneDirectoryEntry[] = [
  {
    id: 'dir-us-fed',
    organization: 'USA.gov Federal Information Center',
    department: 'General Citizen Inquiries',
    number: '1-844-872-4681',
    region: 'US',
    regionLabel: 'United States',
    city: 'Nationwide',
    category: 'Government',
    hours: 'Mon–Fri, 8:00 AM – 8:00 PM ET',
    website: 'https://www.usa.gov',
  },
  {
    id: 'dir-us-usps',
    organization: 'United States Postal Service',
    department: 'Customer Care & Package Tracking',
    number: '1-800-275-8777',
    region: 'US',
    regionLabel: 'United States',
    city: 'Nationwide',
    category: 'Community',
    hours: 'Mon–Sat',
    website: 'https://www.usps.com',
  },
  {
    id: 'dir-us-amtrak',
    organization: 'Amtrak National Rail',
    department: 'Reservations & Station Directory',
    number: '1-800-872-7245',
    region: 'US',
    regionLabel: 'United States',
    city: 'Nationwide',
    category: 'Transport',
    hours: '24/7',
    website: 'https://www.amtrak.com',
  },
  {
    id: 'dir-uk-gov',
    organization: 'GOV.UK Citizens Advice',
    department: 'Public Services Directory',
    number: '0800 144 8848',
    region: 'UK',
    regionLabel: 'United Kingdom',
    city: 'Nationwide',
    category: 'Government',
    hours: 'Mon–Fri, 9:00 AM – 5:00 PM',
    website: 'https://www.citizensadvice.org.uk',
  },
  {
    id: 'dir-uk-rail',
    organization: 'National Rail Enquiries',
    department: 'Timetables & Assisted Travel',
    number: '03457 48 49 50',
    region: 'UK',
    regionLabel: 'United Kingdom',
    city: 'Nationwide',
    category: 'Transport',
    hours: '24/7',
    website: 'https://www.nationalrail.co.uk',
  },
  {
    id: 'dir-in-uidai',
    organization: 'UIDAI Citizen Support',
    department: 'Aadhaar Helpdesk Directory',
    number: '1947',
    region: 'IN',
    regionLabel: 'India',
    city: 'Pan-India',
    category: 'Government',
    hours: '24/7 IVR · 7 AM – 11 PM Agent',
    website: 'https://uidai.gov.in',
  },
  {
    id: 'dir-in-aiims',
    organization: 'National Tele-Consultation (eSanjeevani)',
    department: 'Public Healthcare Directory',
    number: '104',
    region: 'IN',
    regionLabel: 'India',
    category: 'Healthcare',
    city: 'Pan-India',
    hours: '24/7',
  },
  {
    id: 'dir-ca-service',
    organization: 'Service Canada',
    department: 'Federal Programs & Benefits Directory',
    number: '1-800-622-6232',
    region: 'CA',
    regionLabel: 'Canada',
    city: 'Nationwide',
    category: 'Government',
    hours: 'Mon–Fri, 8:00 AM – 5:00 PM',
    website: 'https://www.canada.ca',
  },
  {
    id: 'dir-eu-direct',
    organization: 'Europe Direct Contact Centre',
    department: 'EU Institutions & Citizen Rights',
    number: '00 800 6 7 8 9 10 11',
    region: 'EU',
    regionLabel: 'European Union',
    city: 'Brussels / EU-wide',
    category: 'Government',
    hours: 'Mon–Fri, 9:00 AM – 6:00 PM CET',
    website: 'https://european-union.europa.eu',
  },
  {
    id: 'dir-au-health',
    organization: 'Healthdirect Australia',
    department: 'National Health Directory & Nurse Triage',
    number: '1800 022 222',
    region: 'AU',
    regionLabel: 'Australia',
    city: 'Nationwide',
    category: 'Healthcare',
    hours: '24/7 · Free',
    website: 'https://www.healthdirect.gov.au',
  },
];

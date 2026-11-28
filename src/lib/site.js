import { reader } from './reader.js';

// Site-wide contact details from Keystatic → Site Settings, with safe fallbacks.
export async function getSiteSettings() {
  const s = (await reader.singletons.siteSettings.read()) ?? {};
  return {
    email: s.email?.trim() || '',
    instagramUrl: s.instagramUrl?.trim() || '',
    locationLine: s.locationLine?.trim() || 'Knoxville, Tennessee',
  };
}

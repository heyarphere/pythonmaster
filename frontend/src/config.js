// Public browser configuration. Insert your project's API URL from Supabase → Connect.
// The publishable key is intended for browsers. All authorization lives in PostgreSQL.
export const SUPABASE_URL = 'https://aanxveworwcbwbcmkrnx.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_9cuoDDjqwmQi2kiF1f1u3g_1wbBtlUK';

// Runtime navigation and authentication always follow the actual mount, including previews.
export const SITE_ROOT = import.meta.url ? new URL('./',import.meta.url).href : '';
// Generated hosting settings
export const PUBLIC_ROOT = SITE_ROOT;
export const CLEAN_URLS = false;
// End hosting settings
// Preserve the existing mirror allow-list. Pages strips index.html.
export const AUTH_RETURN = CLEAN_URLS || !SITE_ROOT ? SITE_ROOT : new URL('index.html',SITE_ROOT).href;

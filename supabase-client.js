// Public browser configuration. Insert your project's API URL from Supabase → Connect.
// The publishable key is intended for browsers. All authorization lives in PostgreSQL.
export const SUPABASE_URL = 'https://aanxveworwcbwbcmkrnx.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_9cuoDDjqwmQi2kiF1f1u3g_1wbBtlUK';
export const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(SUPABASE_URL);
let pending;
export async function getClient() {
  if (!configured) throw Error('Email accounts are awaiting the PyPath database connection.');
  if (!pending) {
    pending = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm')
      .then(({createClient}) => createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, storageKey:'pypath.supabase.auth'}
      })).catch(error => { pending = null; throw error; });
  }
  return pending;
}
// PostgREST limits each response. Read every page in a deterministic order.
export async function pages(query) {
  const rows = [];
  for (let from = 0; ; from += 250) {
    const {data,error} = await query().range(from, from + 249);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 250) return rows;
  }
}


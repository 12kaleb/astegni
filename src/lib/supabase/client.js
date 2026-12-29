import { createBrowserClient } from '@supabase/ssr';

// Safe in-memory stub when Supabase environment variables are unconfigured
function createStubClient() {
  return {
    auth: {
      signInWithPassword: async () => ({
        data: { user: null },
        error: new Error('Supabase not configured — using local session'),
      }),
      signUp: async () => ({
        data: { user: null, session: null },
        error: new Error('Supabase not configured — using local session'),
      }),
      signOut: async () => ({ error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({
        data: {
          subscription: {
            unsubscribe: () => {},
          },
        },
      }),
      getClaims: async () => ({ data: null, error: null }),
      verifyOtp: async () => ({ data: null, error: null }),
    },
  };
}

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const isConfigured =
    Boolean(supabaseUrl) &&
    !supabaseUrl.includes('placeholder') &&
    Boolean(supabaseKey) &&
    !supabaseKey.includes('placeholder');

  if (!isConfigured) {
    return createStubClient();
  }

  try {
    return createBrowserClient(supabaseUrl, supabaseKey);
  } catch (err) {
    console.warn('Failed to initialize Supabase browser client, using fallback stub:', err);
    return createStubClient();
  }
}